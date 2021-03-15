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
  // bridge-notifications
  notificationsQueue.defaultProcess('*', 1);
  // bridge-ivalis
  if (IS_PROD) {
    ivalisNotificationsQueue.defaultProcess('*', 1);
    ivalisOrdersQueues.defaultProcess('*', 1);
    ivalisWorkersQueue.defaultProcess('*', 1);
    await ivalisNotificationsQueue.cleanRepeatableJobs();
    ivalisNotificationsQueue.add('fetchIvalisNotifications', {}, {jobId: '1', repeat: {cron: IVALIS_BRIDGE_CRON}});
  }

  // warden
  wardenQueue.defaultProcess('*', 1);

  if (IS_DEV) {
    // ivalisOrdersQueues.add('updateMissionFromIvalisOrder', {
    //   recordId: 'a0K1p00000eUL15EAG',
    //   notificationIds: ['a0F0800000McvwvEAB']
    // });
    // ivalisOrdersQueues.add('createMissionFromIvalisOrder', {
    //   recordId: 'a0K0800000fJO63EAG',
    //   notificationIds: []
    // });
    ivalisOrdersQueues.defaultProcess('*', 1);
  }

  // ivalisNotificationsQueue.add('fetchIvalisNotifications', {});
  // ivalisOrdersQueues.add('rebuildMissionDetailsFromIvalis', {});
  // if (IS_DEV) {
  //   ivalisNotificationsQueue.add('fetchIvalisNotifications', {});
  // }

  await wardenQueue.cleanRepeatableJobs();
  if (!IS_DEV) {
    wardenQueue.add('guardMissionDeadlines', {}, {jobId: '1', repeat: {cron: WARDEN_SERVICE_CRON}});
  }
  if (IS_DEV) {
    // wardenQueue.add('guardMissionDeadlines', {});
    wardenQueue.add('guardApplicationDeadlines', {});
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
