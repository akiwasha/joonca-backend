// @docs http://cronexpressiondescriptor.azurewebsites.net
// @docs https://github.com/OptimalBits/bull/blob/master/REFERENCE.md

import assert from 'assert';
import {
  queues,
  notificationsQueue as ivalisNotificationsQueue,
  ordersQueue as ivalisOrdersQueue
} from '@joonca/bridge-ivalis';
import {emailsQueue} from '@joonca/bridge-notifications';

import {IVALIS_BRIDGE_CRON} from 'src/config/env';

d({queues});

export const start = async () => {
  // core-missions
  emailsQueue.defaultProcess('*', 1);
  // bridge-ivalis
  ivalisNotificationsQueue.defaultProcess('*', 1);
  ivalisOrdersQueue.defaultProcess('*', 1);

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
  await Promise.all([emailsQueue.close(), ivalisNotificationsQueue.close(), ivalisOrdersQueue.close()]);
};
