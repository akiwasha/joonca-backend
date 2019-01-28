import {Job, DoneCallback} from 'bull';
import {getOrder, replyOrder} from 'src/api/ivalis';
import {createMission} from 'src/api/joonca';
import {USER_AGENT} from 'src/config/env';
// import {groupBy, sortBy, mapValues} from 'lodash';
import {castOrderAsMission} from 'src/utils/casting';
import log from '@joonca/utils-logger';

export const processCreateJob = async (job: Job) => {
  const {id, name, data} = job;
  const {recordId} = data;
  const order = await getOrder(recordId);
  const mission = await castOrderAsMission(order);
  const {_id, _sid} = await createMission(mission);
  await replyOrder(recordId, true, {idExternal: _sid, reply: {comment: USER_AGENT}});
  return Promise.resolve({ok: 1, n: 1, _id});
};

export default async (job: Job, done: DoneCallback) => {
  const {id, name, queue, data} = job;
  log.info(`${queue.name} job="${name}/${id}" is being processed...`);
  d('PROCESS_START', {id, name, data});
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
    d('PROCESS_ERR', {id, name, err});
    done(err);
    return;
  }
};
