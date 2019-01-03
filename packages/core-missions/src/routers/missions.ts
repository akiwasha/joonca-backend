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

router.get(
  '/public/missions',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const missions = await Mission.find(
      {isDraft: false},
      {
        projection: {},
        populate: {position: {_id: 1, _sid: 1, name: 1, picture: 1}, organization: {_id: 1, _sid: 1, name: 1}}
      }
    );
    res.json(missions);
  })
);

router.post(
  '/missions/:_sid/apply',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const application = await Mission.createApplication(req.params._sid, req.user.worker._id);
    res.json(application);
  })
);

createResource('Mission', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins
}).build();
