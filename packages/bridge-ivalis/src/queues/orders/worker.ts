import {Job, DoneCallback} from 'bull';
// import log from '@joonca/utils-logger';
import {getOrder, replyOrder} from 'src/api/ivalis';
import {createMission} from 'src/api/joonca';
import {USER_AGENT} from 'src/config/env';
import {castOrderAsMission} from 'src/utils/casting';

export const processCreateJob = async (job: Job) => {
  const {id, name, data} = job;
  const {recordId} = data;
  const order = await getOrder(recordId);
  const {status} = order;
  job.progress(25);
  const mission = await castOrderAsMission(order);
  job.progress(50);
  const {_id, _sid} = await createMission(mission);
  if (status === 'pending') {
    job.progress(75);
    await replyOrder(recordId, true, {idExternal: _sid, reply: {comment: USER_AGENT}});
  }
  job.progress(100);
  return Promise.resolve({ok: 1, n: 1, _id, _sid});
};

export default async (job: Job, done: DoneCallback) => {
  const {id, name, queue, data} = job;
  try {
    switch (name) {
      case 'create':
        const res = await processCreateJob(job);
        done(null, res);
        break;
      default:
        throw new Error(`Unhandled jobName="${name}"`);
    }
  } catch (err) {
    // Forward HTTP response body
    if (err && err.body) {
      err.message = `${err.message}: ${JSON.stringify(err.body)}`;
    }
    done(err);
    return;
  }
};
