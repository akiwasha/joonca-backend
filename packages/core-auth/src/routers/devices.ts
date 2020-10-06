import type {Device} from '@joonca/typings';
import {requireAdminUser} from '@joonca/utils-auth';
import {Model} from '@mongozest/core';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import defaultPlugins from './plugins/defaultPlugins';

const router = createRouter();
export default router;

router.post(
  '/devices/checkin',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Device = db.model('Device');
    const result = await Device.checkIn(req.body, req.user);
    res.json(result);
  })
);

createResource<Device>('Device', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: ['/devices', '/users/:user/devices'],
  params: {
    user: async (_sid: string, model: Model<Device>) => {
      const userId = await model.otherModel('User').lazyIdFromSid(_sid);
      if (!userId) {
        throw createError(404);
      }
      return {ownedBy: userId};
    }
  }
}).build();
