import assert from 'assert';
import {ObjectId} from 'bson';
import {Job} from 'bull';
import {HTTPError} from 'got';
import {
  acknowledgeNotifications as acknowledgeIvalisNotifications,
  correctTimesheetById as correctIvalisTimesheetById,
  createEnrollment as createIvalisEnrollment,
  createPerson as createIvalisPerson,
  deleteEnrollment as deleteIvalisEnrollment,
  getEnrollment as getIvalisEnrollment,
  getPerson as getIvalisPerson,
  getTimesheet as getIvalisTimesheet,
  validateTimesheetById as validateIvalisTimesheetById
} from 'src/api/ivalis';
import {
  createTimesheet,
  findEnrollment,
  findTimesheet,
  findWorker,
  getEnrollment,
  getTimesheet,
  updateEnrollment,
  updateTimesheet,
  updateWorker
} from 'src/api/joonca';
import {IVALIS_ORGANIZATION_ID} from 'src/config/env';
import {castIvalisTimesheet, castWorkerAsIvalisPerson} from 'src/utils/casting';
import log, {chalkString} from 'src/utils/logger';

interface HTTPErrorWithBody extends HTTPError {
  body?: {[s: string]: any};
  statusCode?: number;
}

const safeAcknowledgeIvalisNotifications = async (notificationIds: Array<string>) => {
  try {
    await acknowledgeIvalisNotifications(notificationIds);
  } catch (err) {
    log.warn(`Failed to acknowledge notifications! with err=${err.message}`);
  }
};

export const createTimesheetFromIvalis = async (job: Job) => {
  const {id, name, data} = job;
  const {recordId, notificationIds} = data;
  let ivalisTimesheet;
  try {
    ivalisTimesheet = await getIvalisTimesheet(recordId);
  } catch (err) {
    const {statusCode = 500} = err as HTTPErrorWithBody;
    // Timesheet does not exist anymore
    if (statusCode === 404) {
      log.warn(`Failed to find timesheet=${chalkString(recordId)} on Ivalis API`);
      job.progress(100);
      await safeAcknowledgeIvalisNotifications(notificationIds);
      return {ok: 1, n: 0};
    }
    throw err;
  }
  job.progress(25);

  // Setup filter
  const filter: {provider: string; providerId?: string; badgeNumber?: string} = {provider: 'ivalis'};
  if (ivalisTimesheet.enrollmentId) {
    filter.providerId = ivalisTimesheet.enrollmentId;
  } else {
    log.warn(
      `Missing enrollmentId in ivalis timesheet=${chalkString(recordId)}, try to find via badgeNumber=${chalkString(
        ivalisTimesheet.acronym
      )}`
    );
    filter.badgeNumber = ivalisTimesheet.acronym;
  }

  // Grab related enrollmeent
  const enrollments = await findEnrollment({
    filter,
    projection: {_id: 1, _sid: 1, mission: 1, organization: 1, position: 1, worker: 1, user: 1},
    population: {worker: {_sid: 1}}
  });
  if (!enrollments.length) {
    log.warn(
      `Failed to find enrollment=${chalkString(ivalisTimesheet.enrollmentId)} as a an existing enrollment in Joonca`
    );
    // @NOTE should report an error
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 0, n: 0};
  }
  assert(enrollments.length === 1);
  const enrollment = enrollments[0];
  const {_sid: enrollmentSid, worker, user, mission, organization, position} = enrollment;

  // Cast timesheet
  let timesheet;
  try {
    timesheet = await castIvalisTimesheet(ivalisTimesheet, {
      worker: worker._id,
      user,
      mission,
      organization,
      position,
      enrollment: enrollment._id,
      status: 'submitted'
    });
  } catch (err) {
    log.warn(`Failed to cast ivalis timesheet=${chalkString(recordId)} from err=${chalkString(err.message)}`);
    throw err;
  }
  job.progress(50);

  // Create timesheet
  let result;
  try {
    result = await createTimesheet(timesheet);
  } catch (err) {
    if (err instanceof HTTPError) {
      const {statusCode} = err as HTTPErrorWithBody;
      // Timesheet already exists
      if (statusCode === 409) {
        job.progress(100);
        await safeAcknowledgeIvalisNotifications(notificationIds);
        return {ok: 1, n: 0};
      }
      return;
    }
    throw err;
  }
  const {_id: timesheetId, _sid: timesheetSid} = result;
  job.progress(65);

  // Update worker if blacklisted
  const {wasBlacklisted} = timesheet;
  const {_sid: workerSid} = worker;
  if (wasBlacklisted) {
    log.info(`About to blacklist worker=${chalkString(workerSid)} in Joonca ...`);
    await updateWorker(workerSid, {
      $addToSet: {blacklistedOrganizations: IVALIS_ORGANIZATION_ID}
    });
    log.info(`Successfully blacklist worker=${chalkString(workerSid)} in Joonca`);
    job.progress(70);
  }

  // Update enrollment
  log.info(`About to update enrollment=${chalkString(enrollmentSid)} in Joonca ...`);
  await updateEnrollment(enrollmentSid, {
    $set: {status: 'performed', timesheet: timesheetId}
  });
  log.info(`Successfully updated enrollment=${chalkString(enrollmentSid)} in Joonca`);
  job.progress(75);

  // Acknowledge source notification
  await safeAcknowledgeIvalisNotifications(notificationIds);
  // Return final result
  job.progress(100);
  return {ok: 1, n: 1, _id: timesheetId, _sid: timesheetSid};
};

export const updateTimesheetFromIvalis = async (job: Job) => {
  const {id, name, data} = job;
  const {recordId, notificationIds} = data;
  let ivalisTimesheet;
  try {
    ivalisTimesheet = await getIvalisTimesheet(recordId);
  } catch (err) {
    const {statusCode = 500} = err as HTTPErrorWithBody;
    // Timesheet does not exist anymore
    if (statusCode === 404) {
      log.warn(`Failed to find timesheet=${chalkString(recordId)} on Ivalis API`);
      job.progress(100);
      await safeAcknowledgeIvalisNotifications(notificationIds);
      return {ok: 1, n: 0};
    }
    throw err;
  }
  job.progress(25);

  // Grab related local timesheet
  const timesheets = await findTimesheet({
    filter: {provider: 'ivalis', providerId: ivalisTimesheet.id}
    // projection: {_id: 1, _sid: 1, mission: 1, position: 1, worker: 1}
  });
  if (!timesheets.length) {
    log.warn(`Failed to find timesheet=${chalkString(ivalisTimesheet.id)} as a an existing timesheet in Joonca`);
    // @NOTE should report an error
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 0, n: 0};
  }
  assert(timesheets.length === 1);

  // @TODO should check for updated fields? add history?
  const existingTimesheet = timesheets[0];

  const {_sid: timesheedSid, status, correction: jooncaCorrection} = existingTimesheet;
  const updatedTimesheet = await castIvalisTimesheet(ivalisTimesheet);

  // Maybe we have an updated correction?
  if (status === 'corrected') {
    // Cast as array
    const ivalisCorrections = Array.isArray(ivalisTimesheet.corrections)
      ? ivalisTimesheet.corrections
      : [ivalisTimesheet.corrections];
    const ivalisCorrection = ivalisCorrections.find((correction) => correction.idExternal === timesheedSid);
    if (!ivalisCorrection) {
      // Our correction was deleted/denied
      const correctionStatus = 'refused';
      await updateTimesheet(existingTimesheet._sid, {
        $set: {status: 'reverted', statusRole: 'client', statusDate: new Date(), 'correction.status': correctionStatus}
      });
      log.warn(`Timesheet correction for timesheet=${chalkString(timesheedSid)} has been reverted by Ivalis`);
    } else if (ivalisCorrection.pending === false) {
      // Our correction was accepted but maybe modified
      const wasUpdated = JSON.stringify(updatedTimesheet.workPeriods) !== JSON.stringify(jooncaCorrection.workPeriods);
      const correctionStatus = wasUpdated ? 'refused' : 'accepted';
      await updateTimesheet(existingTimesheet._sid, {
        status: 'updated',
        statusRole: 'client',
        statusDate: new Date(),
        'correction.status': correctionStatus,
        'correction.reply': ivalisCorrection.ivalisComment || ''
      });
      log.warn(
        `Timesheet correction for timesheet=${chalkString(timesheedSid)} has been ${correctionStatus} by Ivalis`
      );
    }
  }

  // Finally let's update the timesheet (workPeriods & blames)
  await updateTimesheet(existingTimesheet._sid, updatedTimesheet);

  // Acknowledge source notification
  await safeAcknowledgeIvalisNotifications(notificationIds);
  // Return final result
  job.progress(100);
  return {ok: 1, n: 1};
};

export const enrollWorkerToIvalisOrder = async (job: Job) => {
  const {id, name, data} = job;
  const {enrollmentSid} = data;

  assert(enrollmentSid, 'Missing "enrollmentSid" in job data');
  const enrollment = await getEnrollment(enrollmentSid, {
    population: {organization: 1, position: 1, mission: 1, worker: 1, user: 1}
  });
  const {mission, worker, user} = enrollment;
  const {_sid: workerSid} = worker;

  // Check the mission
  const {_sid: missionSid, status, provider, providerId} = mission;
  assert(provider === 'ivalis', `Invalid provider="${provider}" in fetched mission with sid=${missionSid}`);
  if (status !== 'scheduled') {
    log.warn(
      `Mission status for mission=${chalkString(missionSid)} is not scheduled anymore, status=${chalkString(
        status
      )} instead`
    );
    job.progress(100);
    return {ok: 0, n: 0}; // ok: 1?
  }
  job.progress(25);

  // @TODO drop-me when deep population is working
  worker.user = user;
  // Get Ivalis person from worker
  let personId;
  // First, check if we have an existing Ivalis person
  if (worker.providers && worker.providers.ivalis && worker.providers.ivalis.id) {
    personId = worker.providers.ivalis.id;
    log.info(`Found existing worker=${chalkString(workerSid)} in Ivalis with id=${chalkString(personId)}`);
  } else {
    // If not create it!
    log.info(`About to create worker=${chalkString(workerSid)} in Ivalis ...`);
    const ivalisPerson = castWorkerAsIvalisPerson(worker);
    const ivalisRes = await createIvalisPerson(ivalisPerson);
    const {id: ivalisPersonId} = ivalisRes.person;
    const createdAt = new Date();
    log.info(`Successfully created worker=${chalkString(workerSid)} in Ivalis with id=${chalkString(ivalisPersonId)}`);
    // Update joonca provider
    log.info(`About to update worker=${chalkString(workerSid)} in Joonca ...`);

    await updateWorker(workerSid, {
      $set: {'providers.ivalis': {id: ivalisPersonId, createdAt, updatedAt: createdAt}}
    });
    log.info(`Successfully updated worker=${chalkString(workerSid)} in Joonca`);
    personId = ivalisPersonId;
  }
  job.progress(50);

  // Create Ivalis enrollment
  const {salary} = mission;
  const ivalisEnrollmentPayload = {
    personId,
    orderId: providerId,
    idExternal: enrollmentSid,
    additionalPerson: false,
    hourlyRate: salary,
    comment: JSON.stringify({missionSid, workerSid, enrollmentSid})
  };
  log.info(
    `About to create enrollment=${chalkString(enrollmentSid)} for worker=${chalkString(workerSid)} in Ivalis ...`
  );
  const ivalisEnrollment = await createIvalisEnrollment(ivalisEnrollmentPayload);
  const {id: ivalisEnrollmentId} = ivalisEnrollment;
  log.info(
    `Successfully created enrollment=${chalkString(enrollmentSid)} in Ivalis with id=${chalkString(ivalisEnrollmentId)}`
  );
  // Wait one second to let the backend eventually settle
  await new Promise((resolve) => setTimeout(resolve, 1 * 1000));
  // Fetch back the enrollment to grab the acronym
  const {acronym = 'n/a'} = await getIvalisEnrollment(ivalisEnrollmentId);
  // Update joonca provider
  log.info(`About to update enrollment=${chalkString(enrollmentSid)} in Joonca ...`);
  await updateEnrollment(enrollmentSid, {
    $set: {provider: 'ivalis', providerId: ivalisEnrollmentId, badgeNumber: acronym}
  });
  log.info(`Successfully updated enrollment=${chalkString(enrollmentSid)} in Joonca`);
  job.progress(75);

  // Return final result
  job.progress(100);
  return {ok: 1, n: 1};
};

export const expelWorkerToIvalisOrder = async (job: Job) => {
  const {id, name, data} = job;
  const {enrollmentSid, providerId} = data;

  assert(enrollmentSid, 'Missing "enrollmentSid" in job data');
  assert(providerId, 'Missing "providerId" in job data');

  // @NOTE joonca enrollment can actually be deleted already!

  // const enrollment = await getEnrollment(enrollmentSid, {
  //   population: {organization: 1, position: 1, mission: 1, worker: 1, user: 1}
  // });
  // const {mission, worker, user} = enrollment;
  // const {_sid: workerSid} = worker;

  // // Check the mission
  // const {_sid: missionSid, status, provider, providerId} = mission;
  // assert(provider === 'ivalis', `Invalid provider="${provider}" in fetched mission with sid=${missionSid}`);
  // job.progress(25);

  // const {providerId: ivalisEnrollmentId} = enrollment;
  // assert(ivalisEnrollmentId, `Missing providerId in fetched enrollment with sid=${enrollmentSid}`);

  log.info(`About to delete enrollment=${chalkString(enrollmentSid)} with id=${chalkString(providerId)} in Ivalis ...`);
  await deleteIvalisEnrollment(providerId);
  log.info(
    `Successfully deleted enrollment=${chalkString(enrollmentSid)} in Ivalis with id=${chalkString(providerId)}`
  );
  // log.info(`About to update enrollment=${chalkString(enrollmentSid)} in Joonca ...`);
  // await updateEnrollment(enrollmentSid, {
  //   $set: {providerId: ivalisEnrollmentId}
  // });
  // log.info(`Successfully deleted enrollment=${chalkString(enrollmentSid)} in Joonca`);
  // job.progress(75);

  // Return final result
  job.progress(100);
  return {ok: 1, n: 1};
};

export const updatePersonFromIvalis = async (job: Job) => {
  const {id, name, data} = job;
  const {recordId, notificationIds} = data;
  let ivalisPerson;
  try {
    ivalisPerson = await getIvalisPerson(recordId);
  } catch (err) {
    const {statusCode = 500} = err as HTTPErrorWithBody;
    // Timesheet does not exist anymore
    if (statusCode === 404) {
      log.warn(`Failed to find person=${chalkString(recordId)} on Ivalis API`);
      await safeAcknowledgeIvalisNotifications(notificationIds);
      job.progress(100);
      return {ok: 1, n: 0};
    }
    throw err;
  }
  job.progress(25);

  // Grab related worker
  const workers = await findWorker({
    filter: {'providers.ivalis.id': ivalisPerson.id},
    projection: {_id: 1, _sid: 1}
  });
  if (!workers.length) {
    log.warn(`Failed to find worker=${chalkString(ivalisPerson.id)} as a an existing worker in Joonca`);
    // @NOTE should report an error?
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 0, n: 0};
  }
  assert(workers.length === 1);
  const worker = workers[0];

  const {status} = ivalisPerson;
  // Worker got blacklisted by Ivalis
  if (status === 'blacklisted') {
    job.progress(50);
    log.warn(`Worker with sid=${chalkString(worker._sid)} got blacklisted by Ivalis!`);
    await updateWorker(worker._sid, {
      $set: {'providers.ivalis.isBlacklisted': true},
      $addToSet: {blacklistedOrganizations: ObjectId.createFromHexString(IVALIS_ORGANIZATION_ID)}
    });
  }

  // Return final result
  job.progress(100);
  return {ok: 1, n: 1};
};

export const updateEnrollmentFromIvalis = async (job: Job) => {
  const {id, name, data} = job;
  const {recordId, notificationIds} = data;
  let ivalisEnrollment;
  try {
    ivalisEnrollment = await getIvalisEnrollment(recordId);
  } catch (err) {
    const {statusCode = 500} = err as HTTPErrorWithBody;
    // Timesheet does not exist anymore
    if (statusCode === 404) {
      log.warn(`Failed to find enrollment=${chalkString(recordId)} on Ivalis API, discarding...`);
      await safeAcknowledgeIvalisNotifications(notificationIds);
      job.progress(100);
      return {ok: 1, n: 0};
    }
    throw err;
  }
  job.progress(25);

  // Grab related enrollment
  const enrollments = await findEnrollment({
    filter: {provider: 'ivalis', providerId: ivalisEnrollment.id},
    projection: {_id: 1, _sid: 1, provider: 1, providerId: 1}
  });
  if (!enrollments.length) {
    log.warn(
      `Failed to find enrollment=${chalkString(
        ivalisEnrollment.id
      )} as a an existing enrollement in Joonca, discarding...`
    );
    // @NOTE should report an error?
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 0, n: 0};
  }

  assert(enrollments.length === 1, `Found ${enrollments.length} enrollments in Joonca!`);
  const enrollment = enrollments[0];
  job.progress(50);

  const {_sid: enrollmentSid} = enrollment;
  const {absence} = ivalisEnrollment;

  // Detect enrollment absence
  if (absence && absence.absent) {
    log.warn(`Found out that enrollment=${chalkString(ivalisEnrollment.id)} was absent!`);
    // Update joonca provider
    log.info(`About to update enrollment=${chalkString(enrollmentSid)} in Joonca ...`);
    await updateEnrollment(enrollmentSid, {
      $set: {status: 'deserted'}
    });
    log.info(`Successfully updated enrollment=${chalkString(enrollmentSid)} in Joonca`);
    job.progress(75);
  }

  // Return final result
  await safeAcknowledgeIvalisNotifications(notificationIds);
  job.progress(100);
  return {ok: 1, n: 1};
};

export const validateIvalisTimesheet = async (job: Job) => {
  const {id, name, data} = job;
  const {timesheetSid} = data;

  assert(timesheetSid, 'Missing "timesheetSid" in job data');
  const timesheet = await getTimesheet(timesheetSid, {
    population: {organization: 1, position: 1, mission: 1, worker: 1, user: 1}
  });
  const {mission, worker, user} = timesheet;
  const {_sid: workerSid} = worker;

  // Check the provider
  const {provider, providerId: ivalisTimesheetId} = timesheet;
  assert(provider === 'ivalis', `Invalid provider="${provider}" in fetched timesheet with sid=${timesheetSid}`);
  assert(ivalisTimesheetId, `Missing providerId in fetched timesheet with sid=${timesheetSid}`);
  job.progress(25);

  log.info(
    `About to validate timesheet=${chalkString(timesheetSid)} for worker=${chalkString(workerSid)} in Ivalis ...`
  );
  const ivalisRes = await validateIvalisTimesheetById(ivalisTimesheetId, timesheet);
  log.info(
    `Successfully validate timesheet=${chalkString(timesheetSid)} in Ivalis with id=${chalkString(ivalisTimesheetId)}`
  );

  // Return final result
  job.progress(100);
  return {ok: 1, n: 1};
};

export const correctIvalisTimesheet = async (job: Job) => {
  const {id, name, data} = job;
  const {timesheetSid} = data;

  assert(timesheetSid, 'Missing "timesheetSid" in job data');
  const timesheet = await getTimesheet(timesheetSid, {
    population: {organization: 1, position: 1, mission: 1, worker: 1, user: 1}
  });
  const {mission, worker, user} = timesheet;
  const {_sid: workerSid} = worker;

  // Check the provider
  const {provider, providerId: ivalisTimesheetId} = timesheet;
  assert(provider === 'ivalis', `Invalid provider="${provider}" in fetched timesheet with sid=${timesheetSid}`);
  assert(ivalisTimesheetId, `Missing providerId in fetched timesheet with sid=${timesheetSid}`);
  job.progress(25);

  // Check that we have a correction
  const {correction} = timesheet;
  assert(correction, `Missing correction in fetched timesheet with sid=${timesheetSid}`);

  log.info(
    `About to correct timesheet=${chalkString(timesheetSid)} for worker=${chalkString(workerSid)} in Ivalis ...`
  );
  const ivalisRes = await correctIvalisTimesheetById(ivalisTimesheetId, timesheet);
  log.info(
    `Successfully correct timesheet=${chalkString(timesheetSid)} in Ivalis with id=${chalkString(ivalisTimesheetId)}`
  );

  // Return final result
  job.progress(100);
  return {ok: 1, n: 1};
};
