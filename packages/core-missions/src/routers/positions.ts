import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
// import createError from 'http-errors';
import createResource from '@mongozest/express-resource';
import {requireUser} from '@joonca/core-auth';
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

router.get(
  '/public/positions',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Position = db.model('Position');
    const positions = await Position.find({isDraft: false}, {projection: {}});
    res.json(positions);
  })
);

createResource('Position', {router, middleware: requireUser({isBlocked: false}), plugins: defaultPlugins}).build();
