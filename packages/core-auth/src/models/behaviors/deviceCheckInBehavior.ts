import createError from 'http-errors';
import {pick} from 'lodash';
import log from '@joonca/utils-logger';

const DEVICE_PROJECTION = {_id: 1, _sid: 1, isBlocked: 1};

export default function deviceCheckInBehavior(model) {
  const Device = model;
  model.addStatics({
    checkIn: async (payload: object, reqUser: object | undefined) => {
      const {udid, ...otherProps} = payload;
      if (!udid) {
        throw createError(400);
      }
      const update = {...otherProps, lastSeenAt: Date.now()};
      // Assign to original user if possible
      if (reqUser && reqUser._id) {
        await Device.updateOne({udid, createdBy: {$exists: false}}, {$set: {createdBy: reqUser._id}});
        update.updatedBy = reqUser._id;
      }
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
      const {ops} = await Device.insertOne(payload);
      device = ops[0];
      const {manufacturer} = device;
      log.warn(`Encountered new ${manufacturer} device`);
      return pick(device, Object.keys(DEVICE_PROJECTION));
    }
  });
}
