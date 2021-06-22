// @docs http://cronexpressiondescriptor.azurewebsites.net
// @docs https://github.com/OptimalBits/bull/blob/master/REFERENCE.md

import {
  ordersQueue as ivalisOrdersQueues,
  notificationsQueue as ivalisNotificationsQueue,
  workersQueue as ivalisWorkersQueue
} from '@joonca/bridge-ivalis';
import {notificationsQueue} from '@joonca/bridge-notifications';
import {wardenQueue} from '@joonca/service-warden';

import {IS_DEV, IS_PROD, IVALIS_BRIDGE_CRON, WARDEN_SERVICE_CRON} from 'src/config/env';

export const start = async () => {
  // bridge-ivalis
  if (IS_PROD) {
    ivalisNotificationsQueue.defaultProcess('*', 1);
    ivalisOrdersQueues.defaultProcess('*', 1);
    ivalisWorkersQueue.defaultProcess('*', 1);
    await ivalisNotificationsQueue.cleanRepeatableJobs();
    ivalisNotificationsQueue.add('fetchIvalisNotifications', {}, {jobId: '1', repeat: {cron: IVALIS_BRIDGE_CRON}});
  }

  if (IS_DEV) {
    // ivalisOrdersQueues.add('updateMissionFromIvalisOrder', {
    //   recordId: 'a0K1p00000eUL15EAG',
    //   notificationIds: ['a0F0800000McvwvEAB']
    // });
    // ivalisOrdersQueues.add('createMissionFromIvalisOrder', {
    //   recordId: 'a0K0800000fJO63EAG',
    //   notificationIds: []
    // });
    // ivalisOrdersQueues.defaultProcess('*', 1);
    ivalisWorkersQueue.add('createTimesheetFromIvalis', {
      recordId: 'a0U0800000Q4MWpEAN',
      notificationIds: []
    });
    ivalisWorkersQueue.defaultProcess('*', 1);
  }

  // bridge-notifications
  if (IS_PROD) {
    notificationsQueue.defaultProcess('*', 1);
  }

  // service-warden
  if (IS_PROD) {
    wardenQueue.defaultProcess('*', 1);
    await wardenQueue.cleanRepeatableJobs();
    wardenQueue.add('guardMissionDeadlines', {}, {jobId: '1', repeat: {cron: WARDEN_SERVICE_CRON}});
    wardenQueue.add('guardApplicationDeadlines', {}, {jobId: '1', repeat: {cron: WARDEN_SERVICE_CRON}});
    wardenQueue.add('dequeueApplications', {}, {jobId: '1', repeat: {cron: WARDEN_SERVICE_CRON}});
  }
  if (IS_DEV) {
    wardenQueue.defaultProcess('*', 1);

    // wardenQueue.add('guardMissionDeadlines', {});
    // wardenQueue.add('sanitizeApplications', {});
    // wardenQueue.add('dequeueApplications', {});
  }
};

export const stop = async () => {
  // d('STOP_QUEUES');
  await Promise.all([
    notificationsQueue.close(),
    ivalisNotificationsQueue.close(),
    ivalisOrdersQueues.close(),
    ivalisWorkersQueue.close(),
    wardenQueue.close()
  ]);
};
