// @docs http://cronexpressiondescriptor.azurewebsites.net
// @docs https://github.com/OptimalBits/bull/blob/master/REFERENCE.md

import {
  ordersQueue as ivalisOrdersQueues,
  notificationsQueue as ivalisNotificationsQueue,
  workersQueue as ivalisWorkersQueue
} from '@joonca/bridge-ivalis';
import {notificationsQueue} from '@joonca/bridge-notifications';
import {wardenQueue} from '@joonca/service-warden';
import log from 'src/utils/logger';

import {
  IS_DEV,
  IS_PROD,
  IVALIS_BRIDGE_CRON,
  IVALIS_BRIDGE_DISABLED,
  WARDEN_SERVICE_ACCOUNTINGJOB_CRON,
  WARDEN_SERVICE_CRON,
  WARDEN_SERVICE_REMINDERJOB_CRON
} from 'src/config/env';

export const start = async () => {
  if (!IVALIS_BRIDGE_DISABLED) {
    ivalisOrdersQueues.defaultProcess('*', 1);
    ivalisWorkersQueue.defaultProcess('*', 1);
    // bridge-ivalis
    if (IS_PROD) {
      ivalisNotificationsQueue.defaultProcess('*', 1);
      await ivalisNotificationsQueue.cleanRepeatableJobs();
      ivalisNotificationsQueue.add('fetchIvalisNotifications', {}, {jobId: '1', repeat: {cron: IVALIS_BRIDGE_CRON}});
    } else if (IS_DEV) {
      // ivalisOrdersQueues.add('updateMissionFromIvalisOrder', {
      //   recordId: 'a0K1p00000eUL15EAG',
      //   notificationIds: ['a0F0800000McvwvEAB']
      // });
      // ivalisOrdersQueues.add('createMissionFromIvalisOrder', {
      //   recordId: 'a0K0800000fJO63EAG',
      //   notificationIds: []
      // });
      // ivalisOrdersQueues.defaultProcess('*', 1);
      // ivalisWorkersQueue.add('createTimesheetFromIvalis', {
      //   recordId: 'a0U0800000Q4MWpEAN',
      //   notificationIds: []
      // });
      // ivalisOrdersQueues.add('publishInvoiceToIvalis', {invoiceSid: 'UpJWF8XYX'});
      // ivalisOrdersQueues.add('publishAllInvoicesToIvalis', {});
    }
  } else {
    log.warn('Ivalis Bridge is disabled!');
  }

  // bridge-notifications
  if (IS_PROD) {
    notificationsQueue.defaultProcess('*', 1);
  } else if (IS_DEV) {
    notificationsQueue.defaultProcess('*', 1);
  }

  // service-warden
  wardenQueue.defaultProcess('*', 1);
  if (IS_PROD) {
    await wardenQueue.cleanRepeatableJobs();
    wardenQueue.add('guardMissionsDeadlines', {}, {jobId: '1', repeat: {cron: WARDEN_SERVICE_CRON}});
    wardenQueue.add('guardApplicationsDeadlines', {}, {jobId: '1', repeat: {cron: WARDEN_SERVICE_CRON}});
    wardenQueue.add('dequeueApplications', {}, {jobId: '1', repeat: {cron: WARDEN_SERVICE_CRON}});
    wardenQueue.add(
      'checkAndNotifySubmittedInvoices',
      {},
      {jobId: '1', repeat: {cron: WARDEN_SERVICE_ACCOUNTINGJOB_CRON}}
    );
    wardenQueue.add(
      'remindWorkersToConfirmApplications',
      {},
      {jobId: '1', repeat: {cron: WARDEN_SERVICE_REMINDERJOB_CRON}}
    );
    // wardenQueue.add('integrateCarrefourData', {}, {jobId: '1', repeat: {cron: WARDEN_SERVICE_CARREFOURJOB_CRON}});
  } else if (IS_DEV) {
    // wardenQueue.add(
    //   'remindWorkersToConfirmApplications',
    //   {},
    //   {jobId: '1', repeat: {cron: WARDEN_SERVICE_REMINDERJOB_CRON}}
    // );
    // wardenQueue.add('geocodeIvalisMissionPlace', {missionSid: 'kUAUP68L2'});
    // wardenQueue.add('sanitizeMissions', {missionSid: '3wo7FbWds'});
    // wardenQueue.add('sanitizeMissions', {});
    // wardenQueue.add('guardMissionsDeadlines', {});
    // wardenQueue.add('guardApplicationsDeadlines', {});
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
