import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';
import createResource from '@mongozest/express-resource';
import {requireUser} from '@joonca/utils-auth';
import defaultPlugins from './plugins/defaultPlugins';

// @types
import {Request, Response, NextFunction} from 'express';

const router = createRouter();
export default router;

router.get('/workers/me', requireUser({role: 'worker'}), (req, res, next) => {
  if (!req.user.worker) {
    next(createError(400));
    return;
  }
  req.url = `/workers/${req.user.worker}`;
  req.bypassAuth = true;
  next('route');
});

/*
router.get('/me/*', (req, res, next) => {
  req.url = req.url.replace(/^\/me/, `/users/${req.user.id}`);
  next('route');
});
*/

router.post(
  '/workers/createProfile',
  requireUser({role: 'worker'}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const createdWorker = await Worker.createProfile(req.body, req.user._id);
    res.json(createdWorker);
  })
);

router.post(
  '/workers/updateProfile',
  requireUser({role: 'worker'}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const updatedWorker = await Worker.updateProfile(req.body, req.user._id);
    res.json(updatedWorker);
  })
);

// router.get(
//   '/workers/fake',
//   // requireUser({role: 'worker'}),
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const Worker = db.model('Worker');
//     const createdWorker = await Worker.insertFakeOne();
//     res.json(createdWorker);
//   })
// );

// @TODO
// {$or: [{role: 'admin', isBlocked: false}, {role: 'worker', isBlocked: false, _id: req.user.worker}]}
createResource('Worker', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins
}).build();
