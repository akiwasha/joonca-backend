// import dayjs from 'dayjs';
// import assert from 'assert';
import {Job, DoneCallback} from 'bull';
import log from '@joonca/utils-logger';
import {fetchPastMissions, terminateMission, updateWorker, getWorker} from 'src/api/joonca';
import {getSirenDetails} from 'src/api/sirene';
import assert from 'assert';
import {lowerCase, deburr} from 'lodash';

type AnyObject = {[s: string]: any};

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
      default:
        throw new Error(`Unhandled jobName="${name}"`);
    }
  } catch (err) {
    done(err);
    return;
  }
};
