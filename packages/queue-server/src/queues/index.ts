// @docs http://cronexpressiondescriptor.azurewebsites.net
// @docs https://github.com/OptimalBits/bull/blob/master/REFERENCE.md

import assert from 'assert';
import {queues as ivalisQueues} from '@joonca/bridge-ivalis';
import {queues as notificationQueues} from '@joonca/bridge-notifications';

// core-missions
const {missions: missionNotifications} = notificationQueues;
const {queue: missionNotificationsQueue, worker: missionNotificationsWorker} = missionNotifications;
// bridge-ivalis
const {notifications: ivalisNotifications, orders} = ivalisQueues;
const {queue: ivalisNotificationsQueue, worker: ivalisNotificationsWorker} = ivalisNotifications;
const {queue: ordersQueue, worker: ordersWorker} = orders;

import {IVALIS_BRIDGE_CRON} from 'src/config/env';

export const start = async () => {
  // core-missions
  missionNotificationsQueue.process('*', 1, missionNotificationsWorker);
  // bridge-ivalis
  ivalisNotificationsQueue.process('*', 1, ivalisNotificationsWorker);
  ordersQueue.process('*', 1, ordersWorker);

  // Hacky way to cleanup the previous repeatable jobs
  const repeatableJobs = await ivalisNotificationsQueue.getRepeatableJobs();
  await repeatableJobs.reduce(async (promiseSoFar, job) => {
    const soFar = await promiseSoFar;
    const {name, id: jobId, tz, cron, ...jobOptions} = job;
    const removeOpts = cron ? {jobId, cron} : {jobId, every: tz * 1};
    return ivalisNotificationsQueue.removeRepeatable(name, removeOpts);
  }, Promise.resolve());
  const repeatableJobsAfterClean = await ivalisNotificationsQueue.getRepeatableJobs();
  assert(!repeatableJobsAfterClean.length);

  // ivalisNotificationsQueue.add('fetch', {});
  ivalisNotificationsQueue.add('fetch', {}, {jobId: '1', repeat: {cron: IVALIS_BRIDGE_CRON}});
  // ivalisNotificationsQueue.add('fetch', {}, {repeat: {jobId: '2', every: 50000}});
};

export const stop = async () => {
  // d('STOP_QUEUES');
  await Promise.all([notificationsQueue.close(), ordersQueue.close()]);
};
