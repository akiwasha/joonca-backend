// @docs http://cronexpressiondescriptor.azurewebsites.net
// @docs https://github.com/OptimalBits/bull/blob/master/REFERENCE.md

import assert from 'assert';
import {forEach, map} from 'lodash';
import {queues as ivalisQueues, notificationsQueue as ivalisNotificationsQueue} from '@joonca/bridge-ivalis';
import {notificationsQueue} from '@joonca/bridge-notifications';
// import {housekeeperQueue} from '@joonca/service-housekeeper';

import {IVALIS_BRIDGE_CRON, HOUSEKEEPER_SERVICE_CRON} from 'src/config/env';

export const start = async () => {
  // d('START!');
  // bridge-notifications
  notificationsQueue.defaultProcess('*', 1);
  // bridge-ivalis
  forEach(ivalisQueues, ({queue}) => {
    queue.defaultProcess('*', 1);
  });
  // warden
  // housekeeperQueue.defaultProcess('*', 1);

  await ivalisNotificationsQueue.cleanRepeatableJobs();
  ivalisNotificationsQueue.add('fetch', {}, {jobId: '1', repeat: {cron: IVALIS_BRIDGE_CRON}});

  // await housekeeperQueue.cleanRepeatableJobs();
  // housekeeperQueue.add('clean', {}, {jobId: '1', repeat: {cron: HOUSEKEEPER_SERVICE_CRON}});

  // ivalisNotificationsQueue.add('fetch', {}, {repeat: {jobId: '2', every: 50000}});
};

export const stop = async () => {
  // d('STOP_QUEUES');
  await Promise.all([...map(ivalisQueues, ({queue}) => queue.close()), notificationsQueue.close()]);
};
