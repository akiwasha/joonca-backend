// @docs http://cronexpressiondescriptor.azurewebsites.net
// @docs https://github.com/OptimalBits/bull/blob/master/REFERENCE.md

import assert from 'assert';
import {queues} from '@joonca/bridge-ivalis';

const {notifications, orders} = queues;
const {queue: notificationsQueue, worker: notificationsWorker} = notifications;
const {queue: ordersQueue, worker: ordersWorker} = orders;
import {IVALIS_BRIDGE_CRON} from 'src/config/env';

export const start = async () => {
  // d('START_QUEUES');
  notificationsQueue.process('*', 1, notificationsWorker);
  ordersQueue.process('*', 1, ordersWorker);

  // Hacky way to cleanup the previous repeatable jobs
  const repeatableJobs = await notificationsQueue.getRepeatableJobs();
  await repeatableJobs.reduce(async (promiseSoFar, job) => {
    const soFar = await promiseSoFar;
    const {name, id: jobId, tz, cron, ...jobOptions} = job;
    const removeOpts = cron ? {jobId, cron} : {jobId, every: tz * 1};
    return notificationsQueue.removeRepeatable(name, removeOpts);
  }, Promise.resolve());
  const repeatableJobsAfterClean = await notificationsQueue.getRepeatableJobs();
  assert(!repeatableJobsAfterClean.length);

  // notificationsQueue.add('fetch', {});
  notificationsQueue.add('fetch', {}, {jobId: '1', repeat: {cron: IVALIS_BRIDGE_CRON}});
  // notificationsQueue.add('fetch', {}, {repeat: {jobId: '2', every: 50000}});
};

export const stop = async () => {
  // d('STOP_QUEUES');
  await Promise.all([notificationsQueue.close(), ordersQueue.close()]);
};
