import {
  populateUserClient,
  populateUserWorker,
  requireAdminUser,
  requireClientUser,
  requireWorkerUser
} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {compose} from 'compose-middleware';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {has} from 'lodash';
import {CLIENT_WORKER_PROJECTION, CLIENT_WORKER_USER_PROJECTION} from 'src/config/api';
import {defaultPlugins, clientWorkerPlugin} from './plugins';

const router = createRouter();
export default router;

router.get(
  '/workers/me',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const workerProfile = await Worker.getProfile(req.user!._id, req.user!.worker!._id, req.query);
    res.json(workerProfile);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user!.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);

router.patch(
  '/workers/me',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const updatedWorker = await Worker.updateWorker(req.body, req.user!._id, req.user!.worker!._id);
    res.json(updatedWorker);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user!.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);

// Patch user
router.patch(
  '/workers/me/user',
  requireWorkerUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const result = await Worker.updateUser(req.body, req.user!._id);
    res.json(result);
  })
);

router.post(
  '/workers/createProfile',
  requireWorkerUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const createdWorker = await Worker.createProfile(req.body, req.user!._id);
    res.json(createdWorker);
  })
);

router.post(
  '/workers/updateProfile',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const updatedWorker = await Worker.updateProfile(req.body, req.user!._id, req.user!.worker!._id);
    res.json(updatedWorker);
  })
);

// Client resource

router.get(
  '/client/workers',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {organization: organizationId} = req.user!.client;
    // const applications = await Application.find(
    //   {worker: workerId},
    //   {projection: {mission: 1, workerStatus: 1, workerStatusDate: 1}, population: {mission: 1}}
    // );
    const applications = await Application.aggregate([
      {
        $match: {organization: organizationId}
      },
      {
        $group: {
          _id: '$worker'
        }
      },
      {
        $lookup: {
          from: 'workers',
          localField: '_id',
          foreignField: '_id',
          as: 'workers'
        }
      },
      {
        $replaceRoot: {newRoot: {$arrayElemAt: ['$workers', 0]}}
      },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'users'
        }
      },
      {
        $addFields: {
          user: {$arrayElemAt: ['$users', 0]}
        }
      },
      {
        $project: {
          ...CLIENT_WORKER_PROJECTION,
          user: CLIENT_WORKER_USER_PROJECTION
        }
      }
    ]);
    res.json(applications);
  })
);

router.post(
  ['/client/workers/:_sid/block', '/client/missions/:mission/workers/:_sid/block'],
  requireClientUser,
  asyncHandler(async (req, res) => {
    // const {mongo: db} = req.app.locals;
    // const Application = db.model('Application');
    // const {_sid} = req.params;
    // const result = await Application.clientAccept(_sid, req.user);
    // res.json(result);
    res.status(405).end();
  })
);

router.post(
  ['/client/workers/:_sid/unblock', '/client/missions/:mission/workers/:_sid/unblock'],
  requireClientUser,
  asyncHandler(async (req, res) => {
    // const {mongo: db} = req.app.locals;
    // const Application = db.model('Application');
    // const {_sid} = req.params;
    // const result = await Application.clientAccept(_sid, req.user);
    // res.json(result);
    res.status(405).end();
  })
);

// Admin resource

// @TODO
// {$or: [{role: 'admin', isBlocked: false}, {role: 'worker', isBlocked: false, _id: req.user!.worker}]}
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
