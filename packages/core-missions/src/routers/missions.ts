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

export const PUBLIC_MISSIONS_PROJECTION = {};
export const PUBLIC_MISSIONS_POPULATION = {
  position: {_id: 1, _sid: 1, name: 1, skills: 1, picture: 1},
  organization: {_id: 1, _sid: 1, name: 1}
};

export const WORKER_MISSIONS_PROJECTION = {};
export const WORKER_POSITIONS_PROJECTION = {_id: 1, _sid: 1, name: 1, picture: 1};
export const WORKER_ORGANIZATIONS_PROJECTION = {_id: 1, _sid: 1, name: 1};

export const WORKER_MISSIONS_POPULATION = {
  position: WORKER_POSITIONS_PROJECTION,
  organization: WORKER_ORGANIZATIONS_PROJECTION
};

router.get(
  '/public/missions',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const missions = await Mission.find(
      {isDraft: false},
      {
        projection: PUBLIC_MISSIONS_PROJECTION,
        population: PUBLIC_MISSIONS_POPULATION
      }
    );
    res.json(missions);
  })
);

router.get(
  '/public/missions/:_sid',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const mission = await Mission.findOne(
      {_sid: req.params._sid, isDraft: false},
      {
        projection: PUBLIC_MISSIONS_PROJECTION,
        population: PUBLIC_MISSIONS_POPULATION
      }
    );
    res.json(mission);
  })
);

router.get(
  '/worker/missions',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const missions = await Mission.find(
      {isDraft: false},
      {
        projection: WORKER_MISSIONS_PROJECTION,
        population: WORKER_MISSIONS_POPULATION
      }
    );
    res.json(missions);
  })
);

router.post(
  '/worker/missions/:_sid/apply',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid: missionSid} = req.params;
    const application = await Application.workerApply(missionSid, req.user);
    res.json(application);
  })
);

router.post(
  '/missions/:_sid/terminate',
  requireUser({role: 'admin', isBlocked: false}),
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
  requireUser({role: 'admin', isBlocked: false}),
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
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins
}).build();
