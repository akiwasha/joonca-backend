/**
 * DEPRECATED
 */

import assert from 'assert';
import to from 'await-to-ts';
import {Job} from 'bull';
import 'dayjs/locale/fr';
import {HTTPError} from 'got';
import {deburr, get, lowerCase} from 'lodash';
import {getWorker, updateWorker} from 'src/api/joonca';
import {getSirenDetails} from 'src/api/sirene';
import {JobResult} from 'src/utils';
import log from 'src/utils/logger';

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
