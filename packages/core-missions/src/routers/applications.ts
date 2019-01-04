import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
// import createError from 'http-errors';
import createResource from '@mongozest/express-resource';
import {requireUser, populateUserWorker} from '@joonca/utils-auth';
import defaultPlugins from './plugins/defaultPlugins';

// @types
import {Request, Response, NextFunction} from 'express';

const router = createRouter();
export default router;

router.get(
  '/workers/me/applications',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  (req, res, next) => {
    d(req.user);
    res.json({ok: 1});
  }
);

createResource('Application', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins
}).build();
