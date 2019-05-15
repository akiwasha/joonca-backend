import {populateUserWorker, requireUser} from '@joonca/utils-auth';
import createResource from '@mongozest/express-resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {Decimal128} from 'mongodb';

import {WORKER_MISSIONS_PROJECTION, WORKER_POSITIONS_PROJECTION} from './missions';
import defaultPlugins from './plugins/defaultPlugins';

export const WORKER_ENROLLMENTS_PROJECTION = {
  _sid: 1,
  mission: 1,
  workerStatus: 1,
  workerStatusDate: 1,
  clientStatus: 1,
  clientStatusDate: 1,
  latestStatus: 1,
  latestStatusDate: 1,
  isClosed: 1,
  createdAt: 1
};
export const WORKER_ORGANIZATIONS_PROJECTION = {
  _sid: 1,
  name: 1
};

const router = createRouter();
export default router;

router.get(
  '/worker/enrollments',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Enrollment = db.model('Enrollment');
    const {_id: workerId} = req.user.worker;
    const enrollments: Array<any> = await Enrollment.aggregate([
      {
        $match: {worker: workerId, isArchivedByWorker: false}
      },
      {
        $lookup: {
          from: 'missions',
          localField: 'mission',
          foreignField: '_id',
          as: 'missions'
        }
      },
      {
        $lookup: {
          from: 'positions',
          localField: 'position',
          foreignField: '_id',
          as: 'positions'
        }
      },
      {
        $lookup: {
          from: 'organizations',
          localField: 'organization',
          foreignField: '_id',
          as: 'organizations'
        }
      },
      {
        $addFields: {
          mission: {$arrayElemAt: ['$missions', 0]},
          position: {$arrayElemAt: ['$positions', 0]},
          organization: {$arrayElemAt: ['$organizations', 0]}
        }
      },
      {
        $project: {
          ...WORKER_ENROLLMENTS_PROJECTION,
          mission: 1,
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION
        }
      },
      {
        $project: {
          ...WORKER_ENROLLMENTS_PROJECTION,
          mission: {$mergeObjects: ['$mission', {position: '$position'}, , {organization: '$organization'}]},
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION
        }
      }
    ]);

    enrollments.forEach(enrollment => {
      const {salary} = enrollment.mission;
      if (salary instanceof Decimal128) {
        enrollment.mission.salary = parseInt(salary.toString(), 10);
      }
    });
    res.json(enrollments);
  })
);

// @TODO add plugin for sid param handling
createResource('Enrollment', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins,
  paths: ['/enrollments', '/missions/:mission/enrollments'],
  params: {
    mission: async (_sid: string, model) => {
      const missionId = await model.otherModel('Mission').lazyIdFromSid(_sid);
      if (!missionId) {
        throw createError(404);
      }
      return {mission: missionId};
    }
  }
}).build();

/*
// @TODO {$or: [{role: 'admin'}]}
router.post(
  '/worker/applications/:_sid/cancel',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.workerCancel(_sid, req.user);
    res.json(result);
  })
);

// @TODO {$or: [{role: 'admin'}]}
router.post(
  '/worker/applications/:_sid/confirm',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.workerConfirm(_sid, req.user);
    res.json(result);
  })
);

// @TODO {$or: [{role: 'admin'}]}
router.post(
  '/worker/applications/:_sid/archive',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.workerArchive(_sid, req.user);
    res.json(result);
  })
);

// @TODO {$or: [{role: 'client'}]} or as client
router.post(
  '/missions/:mission/applications/:_sid/accept',
  requireUser({role: 'admin', isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.clientAccept(_sid, req.user);
    res.json(result);
  })
);

// @TODO {$or: [{role: 'client'}]} or as client
router.post(
  '/missions/:mission/applications/:_sid/reject',
  requireUser({role: 'admin', isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.clientReject(_sid, req.user);
    res.json(result);
  })
);
*/
