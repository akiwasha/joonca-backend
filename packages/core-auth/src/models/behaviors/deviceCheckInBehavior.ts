import createError from 'http-errors';
import {pick} from 'lodash';
import log from '@joonca/utils-logger';

const DEVICE_PROJECTION = {_id: 1, _sid: 1, isBlocked: 1};

export default function deviceCheckInBehavior(model) {
  const Device = model;
  model.addStatics({
    checkIn: async (payload: object) => {
      const {udid, ...otherProps} = payload;
      if (!udid) {
        throw createError(400);
      }
      let {value: device} = await Device.findOneAndUpdate(
        {udid},
        {$set: {...otherProps, lastSeenAt: Date.now()}},
        {
          projection: DEVICE_PROJECTION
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
