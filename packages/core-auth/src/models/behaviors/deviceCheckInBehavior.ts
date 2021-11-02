import type {Device, User} from '@joonca/typings';
import {FilterQuery, Model, SetUpdate} from '@mongozest/core';
import createError from 'http-errors';
import {pick} from 'lodash';
import log from 'src/utils/logger';

const DEVICE_PROJECTION = {_id: 1, _sid: 1, udid: 1, isBlocked: 1};
const ALLOWED_SET_FIELDS = [
  'udid',
  'name',
  'brand',
  'model',
  'manufacturer',
  'isEmulator',
  'isTablet',
  'hasNotch',
  'userAgent',
  'system',
  'application',
  'notifications'
];

export type DeviceCheckInPayload = {
  udid: string;
};

export const deviceCheckInBehavior = (model: Model<Device>): void => {
  const Device = model;
  model.addStatics({
    checkIn: async (payload: DeviceCheckInPayload, reqUser: User) => {
      const {udid, ...otherProps} = payload;
      if (!udid) {
        throw createError(400);
      }
      const update = {...pick(otherProps, ALLOWED_SET_FIELDS), lastSeenAt: new Date()} as SetUpdate<Device>;
      if (reqUser && reqUser._id) {
        // Assign to original user if possible
        await Device.updateOne({udid, createdBy: {$exists: false}} as FilterQuery<Device>, {
          $set: {createdBy: reqUser._id}
        });
        // Assign updatedBy
        update.updatedBy = reqUser._id;
        // Refresh ownership (last user)
        update.ownedBy = reqUser._id;
      }
      log.debug(`About to Device.findOneAndUpdate ${JSON.stringify({udid, update})}`);
      let {value: device} = await Device.findOneAndUpdate(
        {udid},
        {$set: update},
        {
          projection: DEVICE_PROJECTION,
          returnOriginal: false
        }
      );
      if (device) {
        if (device.isBlocked) {
          throw createError(403);
        }
        return device;
      }
      const {ops} = await Device.insertOne({udid, isBlocked: false, ...update});
      device = ops[0];
      const {manufacturer} = device;
      log.warn(`Encountered new ${manufacturer} device`);
      return pick(device, Object.keys(DEVICE_PROJECTION));
    }
  });
};
