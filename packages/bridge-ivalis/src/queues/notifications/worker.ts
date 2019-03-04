import {Job, DoneCallback} from 'bull';
import Bluebird from 'bluebird';
import {groupBy, map, mapValues} from 'lodash';
import log from '@joonca/utils-logger';

import {fetchNotifications, acknowledgeNotifications} from 'src/api/ivalis';
import ordersQueue from 'src/queues/orders';

const sortByLocale = (array: Array<{[s: string]: any}>, key: string) =>
  array.sort((a, b) => a[key].localeCompare(b[key]));

export const processIvalisOrderNotifications = async (notifications: Array<any>) => {
  // const byObjectTypes = groupBy(notifications, 'object');
  const byRecordId = groupBy(notifications, 'recordId');
  return Bluebird.props(
    mapValues(byRecordId, async (records, recordId) => {
      // First sort by timestamp
      sortByLocale(records, 'timestamp');
      // Look for CRUD operations
      const isCreate = records[0].operation === 'create';
      const isUpdate = records[0].operation === 'update';
      const isDelete = records[records.length - 1].operation === 'delete';
      // New object
      let job;
      if (isCreate) {
        // But already deleted!
        if (isDelete) {
          return Promise.resolve({ok: 1, n: 0});
        }
        job = await ordersQueue.add('createMissionFromIvalisOrder', {recordId});
      } else if (isDelete) {
        job = await ordersQueue.add('deleteMissionFromIvalisOrder', {recordId});
      } else if (isUpdate) {
        job = await ordersQueue.add('updateMissionFromIvalisOrder', {recordId});
      } else {
        throw new Error(`Unhandled records`);
      }
      // Acknowledge notifications byRecordId
      const notificationIds: Array<string> = map(records, 'id');
      try {
        await acknowledgeNotifications(notificationIds);
      } catch (err) {
        log.warn('Failed to acknowledge notifications!');
      }
      const {name, id} = job;
      return {ok: 1, n: 1, job: {name, id}};
    })
  );
};

// @TODO allow partial failures
export const fetchIvalisNotifications = async (job: Job) => {
  const notifications = await fetchNotifications();
  const byObjectTypes = groupBy(notifications, 'object');
  const objectTypes = Object.keys(byObjectTypes);
  return await objectTypes.reduce(async (promiseSoFar, objectType) => {
    const soFar: {[s: string]: any} = await promiseSoFar;
    switch (objectType) {
      case 'order':
        soFar[objectType] = await processIvalisOrderNotifications(byObjectTypes[objectType]);
        break;
      default:
        throw new Error(`Unhandled objectType="${objectType}"`);
    }
    return soFar;
  }, Promise.resolve({}));
};

export default async (job: Job, done: DoneCallback) => {
  const {id, name, data} = job;
  log.info(`Processing job with id="${id}" and name="${name}"...`);
  // d('PROCESS_START', {id, name, data});
  try {
    switch (name) {
      case 'fetchIvalisNotifications':
        const res = await fetchIvalisNotifications(job);
        done(null, res);
        break;
      default:
        throw new Error(`Unhandled jobName="${name}"`);
    }
  } catch (err) {
    // d('PROCESS_ERR', {id, name, err});
    done(err);
    return;
  }
};
