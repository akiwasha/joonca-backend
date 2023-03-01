// @docs https://github.com/OptimalBits/bull/blob/develop/REFERENCE.md

import Queue, {Job, DoneCallback} from 'bull';
import assert from 'assert';
import {RedisOptions} from 'ioredis';
import Bluebird from 'bluebird';
import * as Sentry from '@sentry/node';
import exitHook from 'async-exit-hook';
import baseLog from '@joonca/utils-logger';
import chalk from 'chalk';
import {parse} from 'url';
import createMongo, {ObjectId} from '@mongozest/core';
export * from './api/defaultHooks';

import {
  RELEASE_NAME,
  NODE_ENV,
  IS_PROD,
  IS_TEST,
  REDIS_URI,
  REDIS_PASSWORD,
  MONGODB_URI,
  MONGODB_ROOT_PASSWORD
} from 'src/config/env';

if (IS_PROD) {
  Sentry.init({
    release: RELEASE_NAME,
    environment: NODE_ENV,
    dsn: 'https://ae6b5e6ac10d4d99bdea5d2e99a51ded@sentry.io/1385333'
  });
}

// type Worker = (job: Job, done?: DoneCallback) => Promise<void>;

type ExtendedQueueOptions = Queue.QueueOptions & {
  withMongo?: boolean;
  worker?: (job: Job, done: DoneCallback) => Promise<void>;
  log?: typeof baseLog;
};

type ExtendedQueue = Queue.Queue & {
  locals?: {[s: string]: any};
  defaultProcess: (name: string, concurrency: number) => void;
  cleanRepeatableJobs: () => Promise<void>;
};

export const createQueue = (queueName: string, queueOptions: ExtendedQueueOptions = {}) => {
  const {redis: redisOptions, withMongo, log = baseLog, worker, ...otherQueueOptions} = queueOptions;
  const {hostname: host, port, pathname} = parse(REDIS_URI);

  // Add support for a separate password input
  const finalRedisOptions: RedisOptions = {
    host: host || '127.0.0.1',
    port: parseInt(port || '6379', 10),
    db: IS_TEST ? 11 : parseInt((pathname || '/0').slice(1), 10),
    password: REDIS_PASSWORD,
    ...redisOptions
  };
  /*
  var redisOpts = {
    createClient: function(type){
      switch(type){
        case 'client':
          return client;
        case 'subscriber':
          return subscriber;
        default:
          return new Redis({ port:redisPort, host: redisHost,
                  password: redisPass, keyPrefix: "Worker"
          });
      }
    }
  }
  */

  const queue: ExtendedQueue = new Queue(queueName, {...otherQueueOptions, redis: finalRedisOptions});
  queue.locals = {};
  const {locals} = queue;

  if (worker) {
    locals.worker = worker;
    const process = queue.process.bind(queue);
    queue.defaultProcess = (name: string, concurrency: number): void => {
      process(name, concurrency, worker);
    };
  }

  // Hacky way to cleanup the previous repeatable jobs
  queue.cleanRepeatableJobs = async () => {
    const repeatableJobs = await queue.getRepeatableJobs();
    await repeatableJobs.reduce(async (promiseSoFar, job) => {
      const soFar = await promiseSoFar;
      const {name, id: jobId, tz, cron, ...jobOptions} = job;
      const removeOpts = cron ? {jobId, cron} : {jobId, every: tz * 1};
      return queue.removeRepeatable(name, removeOpts);
    }, Promise.resolve());
    const repeatableJobsAfterClean = await queue.getRepeatableJobs();
    assert(!repeatableJobsAfterClean.length);
  };

  if (withMongo) {
    // Use locals to store database refs
    const mongoUrl = new URL(MONGODB_URI);
    if (MONGODB_ROOT_PASSWORD) {
      mongoUrl.username = 'root';
      mongoUrl.password = MONGODB_ROOT_PASSWORD;
    }
    locals.mongo = createMongo(mongoUrl.href);
    // @TODO open async
  }

  const close = queue.close.bind(queue);
  queue.close = async (...args) => {
    if (locals.mongo) {
      try {
        await locals.mongo.disconnect();
      } catch (err) {}
    }
    return close(...args);
  };

  queue.on('error', (err: Error) => {
    const {name: errorName = 'UnknownError', message = err} = err;
    log.warn(`💥 ${queueName} failed with error=${chalk.green(`"${errorName}: ${message}"`)}`);
    if (err.stack) {
      log.trace(`💥 ${queueName} ${err.stack}`);
    }
    // Die on error
    if (IS_PROD) {
      process.exit(1);
    }
  });

  queue.on('waiting', function (id) {
    // const {id, name} = job;
    log.info(`📦 ${queue.name} job="${id}" is waiting to be processed`);
  });

  queue.on('active', function (job) {
    const {id, name: jobName} = job;
    if (IS_PROD) {
      Sentry.configureScope((scope) => {
        scope.setExtra('queue_name', queue.name);
        scope.setExtra('job_name', jobName);
        scope.setExtra('job_id', id);
      });
    }
    log.info(`🚚 ${queue.name} job=${chalk.green(`"${jobName}/${id}"`)} has started`);
  });

  queue.on('resumed', function () {
    log.info(`🚚 ${queue.name} has resumed`);
  });

  queue.on('failed', (job, err: Error) => {
    const {id, name: jobName} = job;
    const {name: errorName = 'UnknownError', message = err} = err;
    if (IS_PROD) {
      Sentry.captureException(err);
    }
    log.warn(
      `💥 ${queueName} job=${chalk.green(`"${jobName}/${id}"`)} failed with error=${chalk.green(
        `"${errorName}: ${message}"`
      )}`
    );
    if (err.stack) {
      log.trace(`💥 ${queueName} ${err.stack}`);
    }
  });

  queue.on('stalled', function (job) {
    const {id, name: jobName} = job;
    if (IS_PROD) {
      Sentry.captureMessage(`${queue.name} job=${chalk.green(`"${jobName}/${id}"`)} has stalled`);
    }
    log.warn(`🚧 ${queue.name} job=${chalk.green(`"${jobName}/${id}"`)} has stalled`);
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
    Bluebird.cast(Promise.all([queue.close(), locals.mongo ? locals.mongo.disconnect() : null])).finally(done);
  });

  return queue;
};

export default createQueue;
