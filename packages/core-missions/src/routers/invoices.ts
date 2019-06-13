import {Router as createRouter} from 'express';
// import asyncHandler from 'express-async-handler';
import createResource from '@mongozest/express-resource';
import {requireAdminUser} from '@joonca/utils-auth';
import createError from 'http-errors';

import defaultPlugins from './plugins/defaultPlugins';

const router = createRouter();
export default router;

createResource('Invoice', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: ['/invoices', '/missions/:mission/invoices', '/workers/:worker/invoices'],
  params: {
    mission: async (_sid: string, model) => {
      const missionId = await model.otherModel('Mission').lazyIdFromSid(_sid);
      if (!missionId) {
        throw createError(404);
      }
      return {mission: missionId};
    },
    worker: async (_sid: string, model) => {
      const workerId = await model.otherModel('Worker').lazyIdFromSid(_sid);
      if (!workerId) {
        throw createError(404);
      }
      return {worker: workerId};
    }
  }
}).build();
