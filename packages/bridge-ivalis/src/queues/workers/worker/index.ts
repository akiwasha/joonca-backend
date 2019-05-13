import {Job, DoneCallback} from 'bull';
import log from '@joonca/utils-logger';

import * as actions from './actions';

export default async (job: Job, done: DoneCallback) => {
  const {id, name, data} = job;
  log.info(`Processing job with id="${id}" and name="${name}"...`);
  try {
    if (!actions[name]) {
      throw new Error(`Unhandled jobName="${name}"`);
    }
    const res = await actions[name](job);
    done(null, res);
  } catch (err) {
    done(err);
    return;
  }
};
