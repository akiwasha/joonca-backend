import Queue from 'bull';
import Bluebird from 'bluebird';
import exitHook from 'async-exit-hook';
import log from '@joonca/utils-logger';

import {REDIS_URI} from 'src/config/env';
import {name} from './../../../package.json';

const QUEUE_NAME = `${name}/orders`;
const queue = new Queue(QUEUE_NAME, REDIS_URI);

queue.on('error', (err: Error) => {
  log.warn(`${QUEUE_NAME} global error`, err.message);
  log.trace(err.stack);
});

// queue.on('active', function(job, jobPromise){
//   // A job has started. You can use `jobPromise.cancel()`` to abort it.
// })

queue.on('failed', (job, err: Error) => {
  const {id, name} = job;
  log.warn(`${QUEUE_NAME} job=${name}/${id} failed with error`, err.message);
  log.trace(err.stack);
});

queue.on('completed', (job, data) => {
  const {id, name, timestamp, processedOn = 0, finishedOn = Date.now(), returnvalue} = job;
  log.info(`${QUEUE_NAME} job="${name}/${id}" ended successfuly, took ${finishedOn - processedOn}ms`);
});

// queue.add({action: 'pull'}, {repeat: {cron: '* * * * *'}});

exitHook((done: () => void) => {
  Bluebird.cast(queue.close()).finally(done);
});

export default queue;
