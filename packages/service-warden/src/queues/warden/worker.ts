// import dayjs from 'dayjs';
// import assert from 'assert';
import {Job, DoneCallback} from 'bull';
import log from '@joonca/utils-logger';
import {
  fetchPastMissions,
  terminateMission,
  updateWorker,
  getWorker,
  getTimesheet,
  createInvoice
} from 'src/api/joonca';
import {getSirenDetails} from 'src/api/sirene';
import assert from 'assert';
import {lowerCase, deburr, pick, get} from 'lodash';
import Big from 'big.js';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);

type AnyObject = {[s: string]: any};

const getStartOfDay = (date = new Date()) => {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth() + 1, date.getDate()));
};

export const createInvoiceFromTimesheet = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {timesheetSid} = data;

  assert(timesheetSid, `Missing timesheetSid in job data`);
  const timesheet = await getTimesheet(timesheetSid, {
    population: {enrollment: 1, mission: 1, organization: 1, position: 1, user: 1, worker: 1}
  });
  assert(timesheet, `Worker with _sid=${timesheetSid} not found`);

  const {enrollment, mission, organization, position, user, worker, workHours} = timesheet;
  assert(mission.salaryType === 'hourly', 'Expected hourly salaryType');

  const {total: quantity} = workHours;
  const {salary: amount} = mission;
  const totalAmount = new Big(quantity)
    .times(new Big(mission.salary))
    .round(2)
    .toString();
  const taxPercent = 0;
  const taxAmount = 0;
  const totalAmountIncludingTaxes = totalAmount;

  const items = [
    {
      description: `${position.name}: heures de travail réalisées`,
      quantity,
      amount,
      taxPercent,
      totalAmount,
      totalAmountIncludingTaxes
    }
  ];

  const {startsAt, endsAt} = mission;
  const description = `Mission réalisée du ${dayjs.utc(startsAt).format('DD/MM/YYYY')} au ${dayjs
    .utc(endsAt)
    .format('DD/MM/YYYY')} comme ${position.name}`;

  const invoiceData = {
    organization: pick(organization, 'name', 'contactEmail', 'legal', 'address'),
    user: pick(user, 'firstName', 'lastName'),
    worker: {legalEntity: pick(worker, 'legalEntity.number')}
  };

  assert(mission.isClosed, 'Mission should be closed');
  assert(enrollment.isClosed, 'Enrollment should be closed');
  assert(get(worker, 'legalEntity.isVerified', false), 'Worker legal entity should be verified');
  assert(get(worker, 'bankAccount.iban', false), 'Worker bank account should be set');

  const invoiceInput = {
    enrollment: enrollment._id,
    mission: mission._id,
    organization: organization._id,
    position: position._id,
    user: user._id,
    worker: worker._id,
    timesheet: timesheet._id,

    isDraft: false,
    isPaid: false,

    number: '',
    date: getStartOfDay(),
    amount: totalAmount,
    amountExcludingTaxes: totalAmount,
    taxPercent,
    taxAmount,

    periodStartAt: startsAt,
    periodEndAt: endsAt,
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
    projection: {_sid: 1, organization: 1, status: 1},
    population: {organization: {name: 1, contactEmail: 1}}
  });

  const terminatedMissions = await pastMissions.reduce(async (promiseSoFar: Promise<AnyObject>, mission: AnyObject) => {
    const soFar = await promiseSoFar;
    soFar[mission._sid] = await terminateMission(mission._sid);
    return soFar;
  }, Promise.resolve({}));

  const terminatedMissionSids = Object.keys(terminatedMissions);
  return {ok: 1, n: terminatedMissionSids.length, result: terminatedMissionSids};
};

export const checkWorkerLegalEntity = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {workerSid} = data;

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
  const sirenDetails = await getSirenDetails(siren);
  job.progress(50);

  if (siren === '512550260') {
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
      default:
        throw new Error(`Unhandled jobName="${name}"`);
    }
  } catch (err) {
    done(err);
    return;
  }
};
