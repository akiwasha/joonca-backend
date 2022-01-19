import {
  populateUserClient,
  populateUserWorker,
  requireAdminUser,
  requireClientUser,
  requireWorkerUser
} from '@joonca/utils-auth';
import {Model, ObjectId} from '@mongozest/core';
import createResource from '@mongozest/resource';
import {compose} from 'compose-middleware';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {isEmpty} from 'lodash';
import {Decimal128} from 'mongodb';
import {
  WORKER_ENROLLMENTS_PROJECTION,
  WORKER_MISSIONS_PROJECTION,
  WORKER_ORGANIZATIONS_PROJECTION,
  WORKER_POSITIONS_PROJECTION,
  WORKER_TIMESHEETS_PROJECTION
} from 'src/config/api';
import {clientOrganizationPlugin, defaultPlugins} from './plugins';

const router = createRouter();
export default router;

router.get(
  '/worker/enrollments',
  requireWorkerUser,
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
          mission: isEmpty(WORKER_MISSIONS_PROJECTION) ? 1 : WORKER_MISSIONS_PROJECTION,
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION,
          timesheet: WORKER_TIMESHEETS_PROJECTION
        }
      },
      {
        $project: {
          ...WORKER_ENROLLMENTS_PROJECTION,
          mission: {$mergeObjects: ['$mission', {position: '$position'}, {organization: '$organization'}]},
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION,
          timesheet: WORKER_TIMESHEETS_PROJECTION
        }
      }
    ]);
    // Manual casting...
    enrollments.forEach((enrollment) => {
      const {mission, timesheet} = enrollment;
      if (mission && mission.salary instanceof Decimal128) {
        enrollment.mission.salary = parseFloat(mission.salary.toString());
      }
      if (timesheet && timesheet.hourCount instanceof Decimal128) {
        timesheet.hourCount = parseFloat(timesheet.hourCount.toString());
      }
    });
    res.json(enrollments);
  })
);

// @TODO {$or: [{role: 'admin'}]}
router.post(
  '/worker/enrollments/:_sid/abort',
  requireWorkerUser,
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
  requireWorkerUser,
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
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Enrollment = db.model('Enrollment');
    const {_sid} = req.params;
    const result = await Enrollment.getTimesheet(_sid, req.user);
    res.json(result);
  })
);

router.get(
  '/worker/enrollments/:_sid',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {_id: workerId} = req.user!.worker!;
    const Enrollment = db.model('Enrollment');
    const {_sid} = req.params;
    const result = await Enrollment.findOne(
      {_sid: _sid, worker: workerId},
      {
        projection: WORKER_ENROLLMENTS_PROJECTION,
        population: {
          mission: WORKER_MISSIONS_PROJECTION,
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION,
          timesheet: WORKER_TIMESHEETS_PROJECTION
        }
      }
    );
    res.json(result);
  })
);

router.post(
  '/client/enrollments/:_sid/cancel',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Enrollment = db.model('Enrollment');
    const {_sid} = req.params;
    const result = await Enrollment.clientCancel(_sid, req.user);
    res.json(result);
  })
);

// Client resource

createResource('Enrollment', {
  router,
  middleware: compose([requireClientUser, populateUserClient({})]),
  plugins: [...defaultPlugins, clientOrganizationPlugin],
  paths: ['/client/enrollments', '/client/missions/:mission/enrollments']
}).build();

// Admin resource

createResource('Enrollment', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: [
    '/enrollments',
    '/organizations/:organization/enrollments',
    '/missions/:mission/enrollments',
    '/workers/:worker/enrollments'
  ],
  params: {
    organization: async (idOrSid: string, model: Model) => {
      const organizationId = ObjectId.isValid(idOrSid)
        ? ObjectId.createFromHexString(idOrSid)
        : await model.otherModel('Organization').lazyIdFromSid(idOrSid);
      if (!organizationId) {
        throw createError(404);
      }
      return {organization: organizationId};
    },
    mission: async (_sid: string, model: Model) => {
      const missionId = await model.otherModel('Mission').lazyIdFromSid(_sid);
      if (!missionId) {
        throw createError(404);
      }
      return {mission: missionId};
    },
    worker: async (_sid: string, model: Model) => {
      const workerId = await model.otherModel('Worker').lazyIdFromSid(_sid);
      if (!workerId) {
        throw createError(404);
      }
      return {worker: workerId};
    }
  }
}).build();
