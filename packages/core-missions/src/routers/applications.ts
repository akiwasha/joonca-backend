import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
// import createError from 'http-errors';
import createResource from '@mongozest/express-resource';
import {requireUser, populateUserWorker} from '@joonca/utils-auth';
import defaultPlugins from './plugins/defaultPlugins';
import {WORKER_MISSIONS_PROJECTION, WORKER_POSITIONS_PROJECTION} from './missions';

// @types
import {Request, Response, NextFunction} from 'express';

const router = createRouter();
export default router;

router.get(
  '/worker/applications',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_id: workerId} = req.user.worker;
    // const applications = await Application.find(
    //   {worker: workerId},
    //   {projection: {mission: 1, workerStatus: 1, workerStatusDate: 1}, population: {mission: 1}}
    // );
    const applications = await Application.aggregate([
      {
        $match: {worker: workerId}
      },
      {
        $lookup: {
          from: 'missions',
          localField: 'mission',
          foreignField: '_id',
          as: 'application_mission'
        }
      },
      {
        $lookup: {
          from: 'positions',
          localField: 'application_mission.position',
          foreignField: '_id',
          as: 'application_mission_position'
        }
      },
      {
        $project: {
          mission: {$arrayElemAt: ['$application_mission', 0]},
          position: {$arrayElemAt: ['$application_mission_position', 0]},
          workerStatus: 1,
          workerStatusDate: 1
        }
      },
      {
        $project: {
          mission: 1,
          position: WORKER_POSITIONS_PROJECTION,
          workerStatus: 1,
          workerStatusDate: 1
        }
      }
    ]);
    res.json(applications);
  })
);

createResource('Application', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins
}).build();
