import {DoneCallback, Job} from 'bull';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import utc from 'dayjs/plugin/utc';
import log from 'src/utils/logger';
import * as workers from './workers';

dayjs.extend(utc);

export default async (job: Job, done: DoneCallback) => {
  const {id, name, data} = job;
  log.info(`Processing job with id="${id}" and name="${name}"...`);

  const worker = workers[name as keyof typeof workers];
  if (worker) {
    try {
      const res = await worker(job);
      done(null, res);
      return;
    } catch (err) {
      done(err as Error);
      return;
    }
  }
  // done(null);
  throw new Error(`Unhandled jobName="${name}"`);
};
