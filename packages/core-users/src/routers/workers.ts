import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';
import createResource from '@mongozest/express-resource';
import {requireAdminUser, requireUser, populateUserWorker} from '@joonca/utils-auth';
import defaultPlugins from './plugins/defaultPlugins';

// @types
import {Request, Response, NextFunction} from 'express';
import {has} from 'lodash';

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
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();

router.get(
  '/workers/:_sid/user',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid: invoiceSid} = req.params;
    const worker = await Worker.findOne({_sid: invoiceSid}, {projection: {user: 1}, population: {user: 1}});
    if (!has(worker, 'user')) {
      throw createError(404);
    }
    res.json(worker.user);
  })
);

router.get(
  '/workers/:_sid/devices',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid: invoiceSid} = req.params;
    const worker = await Worker.findOne({_sid: invoiceSid}, {projection: {user: 1}, population: {user: 1}});
    if (!has(worker, 'user')) {
      throw createError(404);
    }
    const Device = db.model('Device');
    const devices = await Device.find({_id: {$in: worker.user.devices}});
    res.json(devices);
  })
);

router.get(
  '/workers/:_sid/avatar',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid: invoiceSid} = req.params;
    const worker = await Worker.findOne({_sid: invoiceSid}, {projection: {user: 1}, population: {user: {avatar: 1}}});
    if (!has(worker, 'user.avatar')) {
      throw createError(404);
    }
    if (req.hostname !== 'localhost') {
      res.redirect(303, `${req.hostname.replace('api', 'storage')}/files/contents/${worker.user.avatar}`);
      return;
    }
    res.redirect(303, `/storage/files/contents/${worker.user.avatar}`);
    return;
  })
);
