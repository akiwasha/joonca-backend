import log, {chalkNumber, chalkString} from '@joonca/utils-logger';
import assert from 'assert';
import {Job} from 'bull';
import {HTTPError} from 'got';
import createError from 'http-errors';
import {
  acknowledgeNotifications as acknowledgeIvalisNotifications,
  getTimesheet as getIvalisTimesheet,
  getPerson as getIvalisPerson
} from 'src/api/ivalis';
import {
  findApplication,
  createTimesheet,
  getTimesheet,
  findTimesheet,
  updateTimesheet,
  updateWorker,
  findWorker
} from 'src/api/joonca';
import {MINIMUM_SALARY} from 'src/config/env';
import {castIvalisTimesheet} from 'src/utils/casting';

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
  assert(ivalisTimesheet && ivalisTimesheet.enrollmentId);

  // Grab related application/enrollmeent
  const applications = await findApplication({
    filter: {provider: 'ivalis', providerId: ivalisTimesheet.enrollmentId},
    projection: {_id: 1, _sid: 1, mission: 1, position: 1, worker: 1}
  });
  if (!applications.length) {
    log.warn(
      `Failed to find application=${chalkString(ivalisTimesheet.enrollmentId)} as a an existing application in Joonca`
    );
    // @NOTE should report an error
    await safeAcknowledgeIvalisNotifications(notificationIds);
    job.progress(100);
    return {ok: 0, n: 0};
  }
  assert(applications.length === 1);
  const application = applications[0];
  const {worker, mission, position} = application;

  // Cast timesheet
  let timesheet;
  try {
    timesheet = await castIvalisTimesheet(ivalisTimesheet, {worker, mission, position});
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

  const updatedTimesheet = await castIvalisTimesheet(ivalisTimesheet);

  // Grab related timesheet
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
  await updateTimesheet(existingTimesheet._sid, updatedTimesheet);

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
      job.progress(100);
      await safeAcknowledgeIvalisNotifications(notificationIds);
      return {ok: 1, n: 0};
    }
    throw err;
  }
  job.progress(25);

  // Grab related worker
  const workers = await findWorker({
    filter: {provider: 'ivalis', providerId: ivalisPerson.id},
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
  // Worker got blacklisted by Joonca
  if (status === 'blacklisted') {
    job.progress(50);
    log.warn(`Worker with sid=${chalkString(worker._sid)} got blacklisted by Joonca!`);
    await updateWorker(worker._sid, {$set: {'providers.ivalis.isBlacklisted': true}});
  }

  // Return final result
  job.progress(100);
  return {ok: 1, n: 1};
};
