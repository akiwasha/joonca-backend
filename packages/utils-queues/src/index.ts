// @docs https://github.com/OptimalBits/bull/blob/develop/REFERENCE.md

import Queue, {QueueOptions} from 'bull';
import {RedisOptions} from 'ioredis';
import Bluebird from 'bluebird';
import exitHook from 'async-exit-hook';
import log from '@joonca/utils-logger';
import chalk from 'chalk';
import {parse} from 'url';

export const createQueue = (queueName: string, redisUri: string, queueOptions: QueueOptions = {}) => {
  const {hostname: host = '127.0.0.1', port = '6379', pathname = '/0'} = parse(redisUri);
  // Add support for a separate password input
  const redisOptions: RedisOptions = {
    ...(queueOptions.redis || {}),
    host,
    port: parseInt(port, 10),
    db: parseInt(pathname.slice(1), 10)
  };

  const queue = new Queue(queueName, {...queueOptions, redis: redisOptions});

  queue.on('error', (err: Error) => {
    const {name: errorName = 'UnknownError', message = err} = err;
    log.warn(`💥 ${queueName} failed with error=${chalk.green(`"${errorName}: ${message}"`)}`);
    if (err.stack) {
      log.trace(`💥 ${queueName} ${err.stack}`);
    }
    // Die on error
    process.exit(1);
  });

  queue.on('waiting', function(id) {
    // const {id, name} = job;
    log.info(`📦 ${queue.name} job="${id}" is waiting to be processed`);
  });

  queue.on('active', function(job) {
    const {id, name: jobName} = job;
    log.info(`🚚 ${queue.name} job=${chalk.green(`"${jobName}/${id}"`)} has started`, +new Date());
  });

  queue.on('resumed', function() {
    log.info(`🚚 ${queue.name} has resumed`);
  });

  queue.on('failed', (job, err: Error) => {
    const {id, name: jobName} = job;
    const {name: errorName = 'UnknownError', message = err} = err;
    log.warn(
      `💥 ${queueName} job=${chalk.green(`"${jobName}/${id}"`)} failed with error=${chalk.green(
        `"${errorName}: ${message}"`
      )}`
    );
    if (err.stack) {
      log.trace(`💥 ${queueName} ${err.stack}`);
    }
  });

  queue.on('stalled', function(job) {
    const {id, name: jobName} = job;
    log.warn(`🚧 ${queue.name} job=${chalk.green(`"${jobName}/${id}"`)} has stalled`);
  });

  queue.on('completed', (job, data) => {
    const {id, name: jobName, timestamp, processedOn = 0, finishedOn = Date.now(), returnvalue} = job;
    log.info(
      `🚀 ${queueName} job=${chalk.green(`"${jobName}/${id}"`)} ended successfuly, took ${chalk.yellow(
        `${finishedOn - processedOn}`
      )}ms`
    );
  });

  exitHook((done: () => void) => {
    log.info(`${queueName} exit hook called, closing the queue…`);
    Bluebird.cast(queue.close()).finally(done);
  });

  return queue;
};

export default createQueue;
