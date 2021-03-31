// import dayjs from 'dayjs';
// import assert from 'assert';
import {googleCombinedSearch} from '@joonca/utils-maps';
import {notificationsQueue} from '@joonca/bridge-notifications';
// import * as Sentry from '@sentry/node';
import assert from 'assert';
import to from 'await-to-ts';
import Big from 'big.js';
import {DoneCallback, Job} from 'bull';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import utc from 'dayjs/plugin/utc';
import {HTTPError} from 'got';
import {deburr, get, groupBy, keyBy, lowerCase, over, pick} from 'lodash';
import puppeteer from 'puppeteer-core';
import {
  createInvoice,
  fetchApplications,
  fetchEnrollments,
  fetchMissions,
  fetchPastMissions,
  getInvoice,
  getMission,
  getTimesheet,
  getWorker,
  revertApplication,
  terminateMission,
  updateApplication,
  updateInvoice,
  updateMission,
  updateWorker,
  uploadInvoice
} from 'src/api/joonca';
import {getSirenDetails} from 'src/api/sirene';
import {JOONCA_ADMIN_API_KEY, JOONCA_API_ENDPOINT, PUPPETEER_EXECUTABLE_PATH, USER_AGENT} from 'src/config/env';
import log, {chalkJson, chalkNumber, chalkString} from 'src/utils/logger';
import {Application, ApplicationClientStatus} from '@joonca/typings';
// import createHttpError from 'http-errors';

dayjs.extend(utc);

type AnyObject = {[s: string]: any};

const getStartOfDay = (date = new Date()) => {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
};

export const generateInvoicePdf = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {invoiceSid} = data;
  let value = null;

  assert(invoiceSid, `Missing invoiceSid in job data`);
  const invoice = await getInvoice(invoiceSid, {
    population: {enrollment: 1, mission: 1, organization: 1, position: 1, user: 1, worker: 1}
  });
  assert(invoice, `Invoice with _sid=${invoiceSid} not found`);

  const browser = await puppeteer.launch({
    executablePath: PUPPETEER_EXECUTABLE_PATH,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });
  assert(browser, 'puppeteer.launch() failed silently');

  try {
    // First generate pdf via puppeteer
    const page = await browser.newPage();
    const url = `${JOONCA_API_ENDPOINT}/invoices/${invoiceSid}/view`;
    const headers = {
      Authorization: `ApiKey ${JOONCA_ADMIN_API_KEY}`,
      'User-Agent': USER_AGENT
    };
    await page.setExtraHTTPHeaders(headers);
    log.info(`Opening url=${chalkString(url)} to generate pdf`);
    await page.goto(`${JOONCA_API_ENDPOINT}/invoices/${invoiceSid}/view`, {waitUntil: 'networkidle2'});
    const buffer = await page.pdf({format: 'A4'});
    // Then upload the pdf file to storage
    const fileName = `invoice_${invoiceSid}`;
    const uploadResult = await uploadInvoice(buffer, fileName, {
      owner: invoice.user._id,
      key: `invoices/${fileName}`
    });
    assert(uploadResult.uri, 'Expected a "uploadResult.uri"');
    // Then update the invoice with the file
    const updateResult = await updateInvoice(invoiceSid, {file: uploadResult.uri, isDraft: false});
    value = {uri: uploadResult.uri};
  } finally {
    await browser.close();
  }
  return {ok: value ? 1 : 0, value};
};

export const createInvoiceFromTimesheet = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {timesheetSid} = data;
  assert(timesheetSid, `Missing timesheetSid in job data`);
  const timesheet = await getTimesheet(timesheetSid, {
    population: {enrollment: 1, mission: 1, organization: 1, position: 1, user: 1, worker: 1}
  });
  assert(timesheet, `Timesheet with _sid=${timesheetSid} not found`);

  const {enrollment, mission, organization, position, user, worker, minuteCount} = timesheet;
  assert(mission.salaryType === 'hourly', 'Expected hourly salaryType');

  const {salary: amount} = mission;
  const quantity = new Big(minuteCount).div(60).round(2);
  const totalAmount = quantity.times(new Big(mission.salary)).round(2).toString();
  const taxPercent = 0;
  const taxAmount = 0;
  const totalAmountIncludingTaxes = totalAmount;

  const items = [
    {
      description: `${position.name}: heures de travail réalisées`,
      quantity: quantity.toString(),
      amount,
      taxPercent,
      totalAmount,
      totalAmountIncludingTaxes
    }
  ];
  d({items});

  const date = getStartOfDay();
  const {startsAt, endsAt, place} = mission;
  const startsAtDate = dayjs.utc(startsAt).format('DD/MM/YYYY');
  const endsAtDate = dayjs.utc(endsAt).format('DD/MM/YYYY');

  const formattedPeriod = startsAtDate === endsAtDate ? `le ${startsAtDate}` : `du ${startsAtDate} au ${endsAtDate}`;
  const description = `Mission réalisée ${formattedPeriod} comme ${position.name} à ${place.locality} (${place.postalCode})`;

  const invoiceData = {
    mission: pick(mission, 'internalReference'),
    organization: pick(organization, 'name', 'contactEmail', 'legal', 'address'),
    user: pick(user, 'firstName', 'lastName'),
    worker: pick(worker, 'bankAccount', 'legalEntity.number', 'homePlace.name'),
    locals: {
      formattedDate: dayjs(date).locale('fr').format('D MMMM YYYY') // LL
    }
  };

  assert(mission.isClosed, 'Mission should be closed');
  assert(enrollment.isClosed, 'Enrollment should be closed');
  assert(get(worker, 'legalEntity.isVerified', false), 'Worker legal entity should be verified');
  assert(get(worker, 'bankAccount.iban', false), 'Worker bank account should be set');
  const number = `${dayjs().format('YYMMDD')}${id}`;

  const invoiceInput = {
    enrollment: enrollment._id,
    mission: mission._id,
    organization: organization._id,
    position: position._id,
    user: user._id,
    worker: worker._id,
    timesheet: timesheet._id,

    status: 'submitted',
    number,
    date,
    amount: totalAmount,
    amountExcludingTaxes: totalAmount,
    taxPercent,
    taxAmount,

    periodStartsAt: startsAt,
    periodEndsAt: endsAt,
    description,
    items,
    data: invoiceData
  };

  const {_sid} = await createInvoice(invoiceInput);

  return {ok: 1, n: 1, value: {_sid}};
};

export const guardMissionDeadlines = async (job: Job) => {
  // const {id, name, data, queue} = job;

  const pastMissions = await fetchPastMissions({
    filter: {status: {$in: ['published', 'scheduled']}},
    projection: {_id: 1, _sid: 1, organization: 1, status: 1},
    population: {organization: {name: 1, contactEmail: 1}}
  });

  log.info(`Fetched ${pastMissions.length}-length past missions`);

  const terminatedMissions = await pastMissions.reduce(async (promiseSoFar: Promise<AnyObject>, mission: AnyObject) => {
    const soFar = await promiseSoFar;
    const {_id: missionId, _sid: missionSid, status: missionStatus} = mission;

    if (missionStatus === 'published') {
      // @NOTE the mission was never scheduled, we can terminate it
      log.info(`About to terminate un-scheduled mission="${missionSid}" with missionStatus="${missionStatus}"`);
      soFar[missionSid] = await terminateMission(missionSid);
      return soFar;
    } else if (missionStatus === 'scheduled') {
      // @NOTE the mission was scheduled, we should wait (how many days??)
      // We can already terminate non-closed and confirmed applications to cleanup

      const missionEnrollments = await fetchEnrollments({
        filter: {mission: missionId},
        // filter: {mission: missionId, $or: [{isClosed: false}, {workerStatus: 'confirmed'}]},
        projection: {_sid: 1, status: 1, isClosed: 1}
      });
      log.info(`Fetched ${missionEnrollments.length}-length related enrollments`);
      if (!missionEnrollments.length) {
        log.info(`About to terminate scheduled mission="${missionSid}" with no enrollments`);
        soFar[missionSid] = await terminateMission(missionSid);
        return soFar;
      }
      log.info(
        `Skip termination of scheduled mission="${missionSid}" due ${missionEnrollments.length}-length existing enrollments`
      );
      // console.dir({missionEnrollments});
      return soFar;
    }
    return soFar;
  }, Promise.resolve({}));

  const terminatedMissionSids = Object.keys(terminatedMissions);
  return {ok: 1, n: terminatedMissionSids.length, result: terminatedMissionSids};
};

export const guardApplicationDeadlines = async (job: Job) => {
  // const {id, name, data, queue} = job;

  // const penalizedApplications = await fetchApplications({
  //   filter: {isClosed: false, workerStatus: 'applying', clientStatus: 'pending'},
  //   projection: {_id: 1, _sid: 1, clientStatus: 1, clientStatusDate: 1, statusHistory: 1, clientStatusDeadline: 1}
  // });
  // for (const application of penalizedApplications) {
  //   const statusHistory = application.statusHistory!;
  //   if (statusHistory!.length <= 2) {
  //     continue;
  //   }
  //   const firstSchedule = statusHistory!.find(({status}) => status === 'scheduled');
  //   const firstPending = statusHistory!.find(({status}) => status === 'pending');
  //   if (!firstPending || !firstSchedule) {
  //     continue;
  //   }
  //   const firstScheduleDate = new Date(firstSchedule.date);
  //   const firstPendingDate = new Date(firstPending.date);
  //   const diff = firstPendingDate.getTime() - firstScheduleDate.getTime();
  //   if (diff < 2 * 864e5) {
  //     const nextStatusHistory = statusHistory.slice(0, statusHistory.indexOf(firstSchedule) + 1);
  //     await updateApplication(application._sid!, {clientStatus: 'scheduled', statusHistory: nextStatusHistory});
  //     console.dir({diff, nextStatusHistory});
  //   }
  // }

  const allScheduledMissions = await fetchMissions({
    filter: {isClosed: false, status: 'scheduled'},
    projection: {_sid: 1, headCount: 1}
  });
  const allScheduledMissionsById = keyBy(allScheduledMissions, '_id');
  const overloadApplicationSids = [];
  for (const scheduledMissionId of Object.keys(allScheduledMissionsById)) {
    const mission = allScheduledMissionsById[scheduledMissionId];
    const activeApplications = await fetchApplications({
      filter: {
        mission: mission._id,
        isClosed: false,
        workerStatus: {$in: ['applying', 'confirmed']},
        clientStatus: 'scheduled'
      },
      projection: {_id: 1, _sid: 1, clientStatus: 1, clientStatusDate: 1, statusHistory: 1},
      sort: {clientStatusDate: -1}
    });
    const {headCount} = mission;
    if (activeApplications.length > headCount) {
      const overloadCount = activeApplications.length - headCount;
      const overloadApplications = activeApplications.slice(0, overloadCount);
      for (const application of overloadApplications) {
        const statusHistory = application.statusHistory!;
        const nextStatusHistory = statusHistory.slice(0, statusHistory.length - 1);
        const lastStatus = nextStatusHistory[nextStatusHistory.length - 1];
        if (lastStatus.role !== 'client') {
          log.warn(
            `About to queue overloaded application=${chalkString(application._sid)} for mission=${chalkString(
              mission._sid
            )} ...`
          );
          overloadApplicationSids.push(application._sid);
          await updateApplication(application._sid!, {clientStatus: 'queued'});
          continue;
        }
        // assert(
        //   lastStatus.role == 'client',
        //   `Unexpected last status=${lastStatus.status} for application=${application._sid}`
        // );
        log.warn(
          `About to revert overloaded application=${chalkString(application._sid)} for mission=${chalkString(
            mission._sid
          )} ...`
        );
        // overloadApplicationSids.push({
        //   application: application._sid,
        //   headCount,
        //   missionId: mission._id,
        //   missionSid: mission._sid,
        //   currentHeadCount: activeApplications.length,
        //   nextStatus: lastStatus.status
        // });
        overloadApplicationSids.push(application._sid);
        await updateApplication(application._sid!, {clientStatus: lastStatus.status as ApplicationClientStatus});
      }
    }
  }

  const scheduledApplications = await fetchApplications({
    filter: {isClosed: false, workerStatus: 'applying', clientStatus: 'scheduled'},
    projection: {_id: 1, _sid: 1, clientStatus: 1, clientStatusDate: 1, clientStatusDeadline: 1}
  });
  log.info(`Fetched ${scheduledApplications.length}-length scheduled applications`);
  const currentDate = new Date();
  const revertedApplications = await scheduledApplications.reduce(
    async (promiseSoFar: Promise<AnyObject>, application: Application) => {
      const soFar = await promiseSoFar;
      const {_id: applicationId, _sid: applicationSid, clientStatus, clientStatusDate} = application;
      const clientStatusDeadline = new Date(
        application.clientStatusDeadline || new Date(clientStatusDate!).getTime() + 2 * 864e5
      );

      if (clientStatusDeadline < currentDate) {
        // @NOTE the mission was never scheduled, we can terminate it
        log.info(
          `About to revert unresponsive scheduled application="${applicationSid}" with clientStatus="${clientStatus}"`
        );
        soFar[applicationSid!] = await revertApplication(applicationSid!);
        return soFar;
      } else {
        log.info(`clientStatusDeadline=${clientStatusDeadline.toISOString()} is not past, skipping ...`);
      }
      return soFar;
    },
    Promise.resolve({})
  );
  const revertedApplicationSids = Object.keys(revertedApplications);

  const allQueuedApplications = await fetchApplications({
    filter: {isClosed: false, workerStatus: 'applying', clientStatus: 'queued'},
    projection: {_id: 1, _sid: 1, mission: 1, clientStatus: 1, clientStatusDate: 1},
    sort: {clientStatusDate: 1}
  });
  const queuedApplicationsByMission = groupBy(allQueuedApplications, 'mission');
  const dequeuedApplicationSids = [];
  for (const missionId of Object.keys(queuedApplicationsByMission)) {
    const mission = await getMission(missionId, {
      projection: {_id: 1, _sid: 1, headCount: 1, status: 1}
    });
    const {headCount} = mission;
    const confirmedApplications = await fetchApplications({
      filter: {mission: missionId, workerStatus: {$in: ['applying', 'confirmed']}, clientStatus: 'scheduled'},
      projection: {_id: 1, _sid: 1}
    });
    if (confirmedApplications.length >= headCount) {
      continue;
    }
    const availableHeadCount = headCount - confirmedApplications.length;
    const queuedApplications = queuedApplicationsByMission[missionId];
    log.info(
      `Warden detected that ${chalkNumber(availableHeadCount)}-application(s) can be dequeued for mission=${chalkString(
        mission._sid
      )}`
    );
    for (const application of queuedApplications.slice(0, availableHeadCount)) {
      log.info(
        `Warden is dequeuing application with _sid=${chalkString(application._sid)} for mission=${chalkString(
          mission._id
        )} ...`
      );
      const nextClientStatus = mission.status === 'scheduled' ? 'scheduled' : 'accepted';
      await updateApplication(application._sid!, {clientStatus: nextClientStatus});
      // dequeuedApplicationSids.push({application: application._sid, headCount, missionId, missionSid: mission._sid});
      dequeuedApplicationSids.push(application._sid);
      await notificationsQueue.add('notifyWorkerAboutAcceptedApplication', {applicationSid: application._sid});
    }
  }
  if (dequeuedApplicationSids.length) {
    log.info(`${chalkNumber(dequeuedApplicationSids.length)}-application(s) have been dequeued`);
  }
  log.debug(
    `guardApplicationDeadlines job ended with result=${chalkJson({
      ok: 1,
      dequeuedApplicationSids,
      revertedApplicationSids,
      overloadApplicationSids
    })}`
  );
  return {ok: 1, dequeuedApplicationSids, revertedApplicationSids, overloadApplicationSids};
};

export const geocodeIvalisMissionPlace = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {missionSid} = data;

  // Fetch & check worker
  assert(missionSid, `Missing missionSid in job data`);
  const mission = await getMission(missionSid);
  assert(mission, `Mission with _sid=${missionSid} not found`);

  // Place
  const {internalTitle = ''} = mission;
  const {name} = mission.place;
  const placeQuery = `${internalTitle.replace('-', '')}, ${name}`;
  log.info(`About to geocode placeName="${placeQuery}"`);
  let place = null;
  try {
    place = await googleCombinedSearch(placeQuery);
  } catch (err) {
    log.warn(`Encountered an error when forwardGeocodePlace for placeQuery="${placeQuery}"\n${err}`);
    return {ok: 0, n: 0};
  }
  if (!place) {
    log.warn(`Failed initial forwardGeocodePlace for placeQuery="${placeQuery}"`);
    return {ok: 0, n: 0};
  }

  await updateMission(missionSid, {$set: {place}});

  return {ok: 1, n: 1};
};

type JobResult = {ok: 0 | 1; n: number};
export const checkWorkerLegalEntity = async (job: Job): Promise<JobResult> => {
  const {workerSid} = job.data;

  // Fetch & check worker
  assert(workerSid, `Missing workerSid in job data`);
  const worker = await getWorker(workerSid, {population: {user: 1}});
  assert(worker, `Worker with _sid=${workerSid} not found`);
  const {user, legalEntity} = worker;
  assert(legalEntity && legalEntity.number, `Worker with _sid=${workerSid} has no legalEntity`);
  const {number: legalNumber} = legalEntity;
  assert(user && user.lastName, `Missing worker _sid=${workerSid} lastName`);
  const {lastName} = user;

  // Fetch given siren details
  const siren = legalNumber.slice(0, 9);
  const [sirenErr, sirenDetails] = await to(getSirenDetails(siren));
  if (sirenErr) {
    if (!(sirenErr instanceof HTTPError)) {
      throw sirenErr;
    }
    const {response} = sirenErr;
    if (![403].includes(response.statusCode)) {
      throw sirenErr;
    }
    const {body} = response;
    const message = get(body, 'header.message', 'n/a');
    const errorType = 'INSEE_API_ERROR';
    log.warn(
      `Legal verification failed with error="${errorType}", message="${message}" for worker="${workerSid}" with legalNumber="${legalNumber}"`
    );
    await updateWorker(workerSid, {
      'legalEntity.isVerified': false,
      'legalEntity.verificationStatus': 'failure',
      'legalEntity.verificationError': errorType
    });
    return {ok: 0, n: 1};
  }
  job.progress(50);

  if (['512550260', '448917591', '381503531', '514047604'].includes(siren)) {
    log.info(`Legal verification success for worker="${workerSid}" with legalNumber="${legalNumber}"`);
    await updateWorker(workerSid, {
      'legalEntity.isVerified': true,
      'legalEntity.verificationStatus': 'success',
      'legalEntity.verificationError': ''
    });
    job.progress(100);
    return {ok: 1, n: 1};
  }

  // Check returned status code
  const {header, uniteLegale} = sirenDetails;
  assert(header.statut === 200, `Unhandled API response status=${header.statut}`);
  // Check siren match
  const {siren: remoteSiren} = uniteLegale;
  assert(remoteSiren === siren, `legal number mismatch in API response: "${remoteSiren}" !== "${siren}"`);
  // Check legal status
  const {periodesUniteLegale} = uniteLegale;
  const lastPeriodesUniteLegale = periodesUniteLegale[0];
  assert(
    lastPeriodesUniteLegale.dateFin === null,
    `Unexpected non-null dateFin="${lastPeriodesUniteLegale.dateFin}" in first periodesUniteLegale`
  );
  // Is company is still active?
  const {etatAdministratifUniteLegale} = lastPeriodesUniteLegale;
  if (etatAdministratifUniteLegale !== 'A') {
    const errorType = 'INACTIVE_COMPANY';
    log.warn(
      `Legal verification failed with error="${errorType}" for worker="${workerSid}" with legalNumber="${legalNumber}"`
    );
    await updateWorker(workerSid, {
      'legalEntity.isVerified': false,
      'legalEntity.verificationStatus': 'failure',
      'legalEntity.verificationError': errorType
    });
    job.progress(100);
    return {ok: 0, n: 1};
  }
  // Is it a valid status?
  const {categorieJuridiqueUniteLegale} = lastPeriodesUniteLegale;
  if (categorieJuridiqueUniteLegale !== '1000') {
    const errorType = 'INVALID_COMPANY_CATEGORY';
    log.warn(
      `Legal verification failed with error="${errorType}" for worker="${workerSid}" with legalNumber="${legalNumber}"`
    );
    await updateWorker(workerSid, {
      'legalEntity.isVerified': false,
      'legalEntity.verificationStatus': 'failure',
      'legalEntity.verificationError': errorType
    });
    job.progress(100);
    return {ok: 0, n: 1};
  }
  // Does the name matches?
  const {nomUniteLegale} = lastPeriodesUniteLegale;
  const normalizedLegalName = lowerCase(deburr(nomUniteLegale));
  const normalizedWorkerLastName = lowerCase(deburr(lastName));
  if (normalizedLegalName !== normalizedWorkerLastName) {
    const errorType = 'INVALID_LEGAL_NAME';
    log.warn(
      `Legal verification failed with error="${errorType}" for worker="${workerSid}" with legalNumber="${legalNumber}"`
    );
    await updateWorker(workerSid, {
      'legalEntity.isVerified': false,
      'legalEntity.verificationStatus': 'failure',
      'legalEntity.verificationError': errorType
    });
    job.progress(100);
    return {ok: 0, n: 1};
  }

  log.info(`Legal verification success for worker="${workerSid}" with legalNumber="${legalNumber}"`);
  await updateWorker(workerSid, {
    'legalEntity.isVerified': true,
    'legalEntity.verificationStatus': 'success',
    'legalEntity.verificationError': ''
  });
  job.progress(100);
  return {ok: 1, n: 1};
};

export default async (job: Job, done: DoneCallback) => {
  const {id, name, data} = job;
  log.info(`Processing job with id="${id}" and name="${name}"...`);
  try {
    switch (name) {
      case 'guardMissionDeadlines': {
        const res = await guardMissionDeadlines(job);
        done(null, res);
        break;
      }
      case 'guardApplicationDeadlines': {
        const res = await guardApplicationDeadlines(job);
        done(null, res);
        break;
      }
      case 'geocodeIvalisMissionPlace': {
        const res = await geocodeIvalisMissionPlace(job);
        done(null, res);
        break;
      }
      case 'checkWorkerLegalEntity': {
        const res = await checkWorkerLegalEntity(job);
        done(null, res);
        break;
      }
      case 'createInvoiceFromTimesheet': {
        const res = await createInvoiceFromTimesheet(job);
        done(null, res);
        break;
      }
      case 'generateInvoicePdf': {
        const res = await generateInvoicePdf(job);
        done(null, res);
        break;
      }
      default:
        throw new Error(`Unhandled jobName="${name}"`);
    }
  } catch (err) {
    done(err);
    return;
  }
};
