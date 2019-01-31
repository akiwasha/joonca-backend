// @docs http://cronexpressiondescriptor.azurewebsites.net

import {queues} from '@joonca/bridge-ivalis';

const {notifications, orders} = queues;
const {queue: notificationsQueue, worker: notificationsWorker} = notifications;
const {queue: ordersQueue, worker: ordersWorker} = orders;

export const start = async () => {
  // d('START_QUEUES');
  notificationsQueue.process('*', 1, notificationsWorker);
  ordersQueue.process('*', 1, ordersWorker);

  const repeatableJobs = await notificationsQueue.getRepeatableJobs();
  repeatableJobs.reduce(async (promiseSoFar, job) => {
    const soFar = await promiseSoFar;
    const {name, id: jobId, tz, cron, ...jobOptions} = job;
    const removeOpts = cron ? {jobId, cron} : {jobId, every: tz * 1};
    return notificationsQueue.removeRepeatable(name, removeOpts);
  }, Promise.resolve());
  // const repeatableJobsBis = await notificationsQueue.getRepeatableJobs();

  // notificationsQueue.add('fetch', {});
  notificationsQueue.add('fetch', {}, {repeat: {jobId: '1', cron: '*/2 * * * *'}});
  // notificationsQueue.add('fetch', {}, {repeat: {jobId: '2', every: 50000}});
};

export const stop = async () => {
  // d('STOP_QUEUES');
  await Promise.all([notificationsQueue.close(), ordersQueue.close()]);
};
