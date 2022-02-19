import {DoneCallback, Job} from 'bull';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import utc from 'dayjs/plugin/utc';
import {IS_PROD} from 'src/config/env';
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
  log.warn(`Unhandled jobName="${name}"`);
  if (IS_PROD) {
    done(new Error(`Unhandled jobName="${name}"`));
    return;
  }
  done(null);
};
