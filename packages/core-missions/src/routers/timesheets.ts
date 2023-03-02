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
import {Decimal128} from 'mongodb';
import {
  WORKER_ENROLLMENTS_PROJECTION,
  WORKER_MISSIONS_PROJECTION,
  WORKER_ORGANIZATIONS_PROJECTION,
  WORKER_POSITIONS_PROJECTION,
  WORKER_TIMESHEETS_FILTER,
  WORKER_TIMESHEETS_PROJECTION
} from 'src/config/api';
import {clientOrganizationPlugin, defaultPlugins} from './plugins';
import log, {chalkString} from 'src/utils/logger';

const router = createRouter();
export default router;

router.all('/admin/worker/*', requireAdminUser, (req, res, next) => {
  const nextUserId = req.header('X-User-Id');
  if (!nextUserId) {
    throw createError(400);
  }
  const {mongo: db} = req.app.locals;
  const User = db.model('User');
  log.warn(
    `Admin user with _id=${chalkString(req.user._id)} is impersonating user with _id=${chalkString(nextUserId)}`
  );
  User.deserializeFromSession(nextUserId).then((nextUser) => {
    req.url = req.url.replace(/^\/admin/, '');
    req.user = nextUser;
    next('route');
  });
});

router.get(
  '/worker/timesheets',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Timesheet = db.model('Timesheet');
    const {_id: workerId} = req.user.worker;
    const timesheets = await Timesheet.aggregate([
      {
        $match: {worker: workerId, ...WORKER_TIMESHEETS_FILTER}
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
          from: 'enrollments',
          localField: 'enrollment',
          foreignField: '_id',
          as: 'enrollments'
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
          enrollment: {$arrayElemAt: ['$enrollments', 0]},
          organization: {$arrayElemAt: ['$organizations', 0]}
        }
      },
      {
        $project: {
          ...WORKER_TIMESHEETS_PROJECTION,
          // mission: WORKER_MISSIONS_PROJECTION,
          mission: 1,
          position: WORKER_POSITIONS_PROJECTION,
          enrollment: WORKER_ENROLLMENTS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION
        }
      },
      {
        $project: {
          ...WORKER_TIMESHEETS_PROJECTION,
          mission: {$mergeObjects: ['$mission', {position: '$position'}, , {enrollment: '$enrollment'}]},
          position: WORKER_POSITIONS_PROJECTION,
          enrollment: WORKER_ENROLLMENTS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION
        }
      }
    ]);
    // Manual casting...
    timesheets.forEach((timesheet) => {
      if (timesheet && timesheet.hourCount instanceof Decimal128) {
        timesheet.hourCount = parseFloat(timesheet.hourCount.toString());
      }
    });
    res.json(timesheets);
  })
);

router.get(
  '/worker/timesheets/:_sid',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Timesheet = db.model('Timesheet');
    const {_sid} = req.params;
    const result = await Timesheet.findOne(
      {_sid, user: req.user._id},
      {
        projection: WORKER_TIMESHEETS_PROJECTION,
        population: {
          mission: WORKER_MISSIONS_PROJECTION,
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION
        }
      }
    );
    if (!result) {
      throw createError(404);
    }
    res.json(result);
  })
);

// @TODO {$or: [{role: 'admin'}]}
router.post(
  '/worker/timesheets/:_sid/validate',
  requireWorkerUser,
  populateUserWorker({_id: 1, bankAccount: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Timesheet = db.model('Timesheet');
    const {_sid} = req.params;
    const {customNumber} = req.body
    const result = await Timesheet.workerValidate(_sid, req.user, customNumber);
    res.json(result);
  })
);

// @TODO {$or: [{role: 'admin'}]}
router.post(
  '/worker/timesheets/:_sid/correct',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Timesheet = db.model('Timesheet');
    const {_sid} = req.params;
    const result = await Timesheet.workerCorrect(_sid, req.user, req.body);
    res.json(result);
  })
);

// Client resource

router.post(
  '/client/timesheets',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Timesheet = db.model('Timesheet');
    const result = await Timesheet.clientCreate(req.user, req.body);
    res.json(result);
  })
);

router.post(
  '/client/timesheets/:_sid/send',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Timesheet = db.model('Timesheet');
    const {_sid} = req.params;
    const result = await Timesheet.clientSend(_sid, req.user, req.body);
    res.json(result);
  })
);

createResource('Timesheet', {
  router,
  middleware: compose([requireClientUser, populateUserClient({})]),
  plugins: [...defaultPlugins, clientOrganizationPlugin],
  paths: ['/client/timesheets', '/client/missions/:mission/timesheets']
}).build();

// Admin resource

createResource('Timesheet', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: [
    '/timesheets',
    '/organizations/:organization/timesheets',
    '/missions/:mission/timesheets',
    '/workers/:worker/timesheets'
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
