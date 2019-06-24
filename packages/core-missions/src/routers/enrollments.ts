import {populateUserWorker, requireUser} from '@joonca/utils-auth';
import createResource from '@mongozest/express-resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {Decimal128} from 'mongodb';

import {
  WORKER_ENROLLMENTS_PROJECTION,
  WORKER_POSITIONS_PROJECTION,
  WORKER_ORGANIZATIONS_PROJECTION,
  WORKER_TIMESHEETS_PROJECTION
} from 'src/config/api';
import defaultPlugins from './plugins/defaultPlugins';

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
      {$sort: {createdAt: -1}},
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
        $lookup: {
          from: 'timesheets',
          localField: 'timesheet',
          foreignField: '_id',
          as: 'timesheets'
        }
      },
      {
        $addFields: {
          mission: {$arrayElemAt: ['$missions', 0]},
          position: {$arrayElemAt: ['$positions', 0]},
          organization: {$arrayElemAt: ['$organizations', 0]},
          timesheet: {$arrayElemAt: ['$timesheets', 0]}
        }
      },
      {
        $project: {
          ...WORKER_ENROLLMENTS_PROJECTION,
          mission: 1,
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION,
          timesheet: WORKER_TIMESHEETS_PROJECTION
        }
      },
      {
        $project: {
          ...WORKER_ENROLLMENTS_PROJECTION,
          mission: {$mergeObjects: ['$mission', {position: '$position'}, , {organization: '$organization'}]},
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION,
          timesheet: WORKER_TIMESHEETS_PROJECTION
        }
      }
    ]);
    // Manual casting...
    enrollments.forEach(enrollment => {
      const {mission, timesheet} = enrollment;
      if (mission && mission.salary instanceof Decimal128) {
        enrollment.mission.salary = parseInt(mission.salary.toString(), 10);
      }
      if (timesheet && timesheet.workHours.total instanceof Decimal128) {
        timesheet.workHours.total = parseInt(timesheet.workHours.total.toString(), 10);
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
  paths: ['/enrollments', '/missions/:mission/enrollments', '/workers/:worker/enrollments'],
  params: {
    mission: async (_sid: string, model) => {
      const missionId = await model.otherModel('Mission').lazyIdFromSid(_sid);
      if (!missionId) {
        throw createError(404);
      }
      return {mission: missionId};
    },
    worker: async (_sid: string, model) => {
      const workerId = await model.otherModel('Worker').lazyIdFromSid(_sid);
      if (!workerId) {
        throw createError(404);
      }
      return {worker: workerId};
    }
  }
}).build();

// @TODO {$or: [{role: 'admin'}]}
router.post(
  '/worker/enrollments/:_sid/abort',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Enrollment = db.model('Enrollment');
    const {_sid} = req.params;
    const result = await Enrollment.workerAbort(_sid, req.user);
    res.json(result);
  })
);

// @TODO {$or: [{role: 'admin'}]}
router.post(
  '/worker/enrollments/:_sid/archive',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Enrollment = db.model('Enrollment');
    const {_sid} = req.params;
    const result = await Enrollment.workerArchive(_sid, req.user);
    res.json(result);
  })
);

// @TODO {$or: [{role: 'admin'}]}
router.get(
  '/worker/enrollments/:_sid/timesheet',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Enrollment = db.model('Enrollment');
    const {_sid} = req.params;
    const result = await Enrollment.getTimesheet(_sid, req.user);
    res.json(result);
  })
);
