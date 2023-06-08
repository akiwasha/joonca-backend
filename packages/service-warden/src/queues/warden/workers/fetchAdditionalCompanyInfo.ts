import assert from 'assert';
import to from 'await-to-ts';
import {Job} from 'bull';
import 'dayjs/locale/fr';
import {HTTPError} from 'got';
import {get} from 'lodash';
import {getWorker, updateWorker} from 'src/api/joonca';
import {getCompanyInfoFromPappers} from 'src/api/pappers';
import {JobResult} from 'src/utils';
import log from 'src/utils/logger';

export const fetchAdditionalCompanyInfo = async (job: Job): Promise<JobResult> => {
  const {workerSid} = job.data;

  // Fetch & check worker
  assert(workerSid, `Missing workerSid in job data`);
  const worker = await getWorker(workerSid);
  assert(worker, `Worker with _sid=${workerSid} not found`);
  const {legalEntity} = worker;
  assert(legalEntity && legalEntity.number, `Worker with _sid=${workerSid} has no legalEntity`);

  // Fetch compayn info from Pappers Api
  const [companyErr, companyDetails] = await to(getCompanyInfoFromPappers(legalEntity.number));
  if (companyErr) {
    if (!(companyErr instanceof HTTPError)) {
      throw companyErr;
    }
    const {response} = companyErr;
    if (![403].includes(response.statusCode)) {
      throw companyErr;
    }
    const {body} = response;
    const message = get(body, 'header.message', 'n/a');
    const errorType = 'PAPPERS_API_ERROR';
    log.warn(
      `Failed to fetch vatNumber and shareCapital with error="${errorType}", message="${message}" for worker="${workerSid}" with legalNumber="${legalEntity.number}"`
    );
    await updateWorker(workerSid, {'legalEntity.verificationError': errorType});
    return {ok: 0, n: 1};
  }
  job.progress(50);

  const {capital_formate, numero_tva_intracommunautaire} = companyDetails;
  const update = {
    'legalEntity.shareCapital': capital_formate,
    'legalEntity.vatNumber': numero_tva_intracommunautaire,
    'legalEntity.verificationError': ''
  };
  await updateWorker(workerSid, update);
  job.progress(100);

  return {ok: 1, n: 1};
};
