import {Router as createRouter} from 'express';
import assert from 'assert';
import {pick} from 'lodash';
import asyncHandler from 'express-async-handler';
import {requireUser} from '@joonca/utils-auth';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';
import createResource from '@mongozest/express-resource';
import defaultPlugins from './plugins/defaultPlugins';

// @types
import {Request, Response, NextFunction} from 'express';
import {Model} from '@mgcrea/mongozest';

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

createResource('Device', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins,
  paths: ['/devices', '/users/:user/devices'],
  params: {
    user: async (_sid: string, model: Model<DeviceSchema>) => {
      d('user');
      const userId = await model.otherModel('User').lazyIdFromSid(_sid);
      if (!userId) {
        throw createError(404);
      }
      return {ownedBy: userId};
    }
  }
}).build();
