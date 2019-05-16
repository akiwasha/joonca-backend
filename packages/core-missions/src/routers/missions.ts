import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {Model} from '@mgcrea/mongozest';
import createResource from '@mongozest/express-resource';

import {requireUser, requireAdminUser, requireWorkerUser, populateUserWorker} from '@joonca/utils-auth';
import defaultPlugins from './plugins/defaultPlugins';

// @types
import {Application, Request, Response, NextFunction} from 'express';
import {MissionSchema} from 'src/models/mission';

const router = createRouter();
export default router;

// router.post(
//   '/workers/createProfile',
//   requireUser({role: 'worker'}),
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const Worker = db.model('Worker');
//     const createdWorker = await Worker.createProfile(req.body, req.user._id);
//     res.json(createdWorker);
//   })
// );

export const PUBLIC_MISSIONS_FILTER = () => ({isPublished: true, enrollmentDeadline: {$gte: new Date()}});
export const PUBLIC_MISSIONS_PROJECTION = {};
export const PUBLIC_MISSIONS_POPULATION = {
  position: {_id: 1, _sid: 1, name: 1, skills: 1, picture: 1},
  organization: {_id: 1, _sid: 1, name: 1}
};

export const WORKER_MISSIONS_FILTER = () => ({isPublished: true, enrollmentDeadline: {$gte: new Date()}});
export const WORKER_MISSIONS_PROJECTION = {};
export const WORKER_POSITIONS_PROJECTION = {_id: 1, _sid: 1, name: 1, picture: 1};
export const WORKER_ORGANIZATIONS_PROJECTION = {_id: 1, _sid: 1, name: 1};

export const WORKER_MISSIONS_POPULATION = {
  position: WORKER_POSITIONS_PROJECTION,
  organization: WORKER_ORGANIZATIONS_PROJECTION
};

// Public API

router.get(
  '/public/missions',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission') as Model<MissionSchema>;
    const missions = await Mission.find(PUBLIC_MISSIONS_FILTER(), {
      projection: PUBLIC_MISSIONS_PROJECTION,
      population: PUBLIC_MISSIONS_POPULATION
    });
    res.json(missions);
  })
);

router.get(
  '/public/missions/:_sid',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const mission = await Mission.findOne(
      {...PUBLIC_MISSIONS_FILTER, _sid: req.params._sid},
      {
        projection: PUBLIC_MISSIONS_PROJECTION,
        population: PUBLIC_MISSIONS_POPULATION
      }
    );
    res.json(mission);
  })
);

// Worker API

router.get(
  '/worker/missions',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const missions = await Mission.find(WORKER_MISSIONS_FILTER(), {
      projection: WORKER_MISSIONS_PROJECTION,
      population: WORKER_MISSIONS_POPULATION
    });
    res.json(missions);
  })
);

router.post(
  '/worker/missions/:_sid/apply',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res, next) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid: missionSid} = req.params;
    try {
      const application = await Application.workerApply(missionSid, req.user);
      res.json(application);
    } catch (err) {
      // @NOTE gracefully handle duplicate applications
      const {errmsg = ''} = err;
      if (errmsg.startsWith('E11000')) {
        next(createError(409, `An application already exists`));
        return;
      }
      throw err;
    }
  })
);

router.post(
  '/missions/:_sid/cancel',
  requireAdminUser, // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.cancel(missionSid, req.user);
    res.json(result);
  })
);

router.post(
  '/missions/:_sid/close',
  requireAdminUser, // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    // const result = await Mission.close(missionSid, req.user);
    // res.json(result);
    throw createError(501);
  })
);

router.post(
  '/missions/:_sid/publish',
  requireAdminUser, // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.publish(missionSid, req.user);
    res.json(result);
  })
);

// Admin API

router.post(
  '/missions/:_sid/terminate',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.terminate(missionSid, req.user);
    res.json(result);
  })
);

router.post(
  '/missions/:_sid/schedule',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.schedule(missionSid, req.user);
    res.json(result);
  })
);

createResource('Mission', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
