import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';
import createResource from '@mongozest/express-resource';
import {requireUser, populateUserWorker} from '@joonca/utils-auth';
import defaultPlugins from './plugins/defaultPlugins';

// @types
import {Request, Response, NextFunction} from 'express';

const router = createRouter();
export default router;

router.get(
  '/workers/me',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const workerProfile = await Worker.getProfile(req.user._id, req.user.worker._id, req.query);
    res.json(workerProfile);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);

router.patch(
  '/workers/me',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const updatedWorker = await Worker.updateWorker(req.body, req.user._id, req.user.worker._id);
    res.json(updatedWorker);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);

// Patch user
router.patch(
  '/workers/me/user',
  requireUser({role: 'worker', isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const result = await Worker.updateUser(req.body, req.user._id);
    res.json(result);
  })
);

router.post(
  '/workers/createProfile',
  requireUser({role: 'worker', isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const createdWorker = await Worker.createProfile(req.body, req.user._id);
    res.json(createdWorker);
  })
);

router.post(
  '/workers/updateProfile',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const updatedWorker = await Worker.updateProfile(req.body, req.user._id, req.user.worker._id);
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
