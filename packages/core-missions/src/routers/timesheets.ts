import {
  populateUserClient,
  populateUserWorker,
  requireAdminUser,
  requireClientUser,
  requireWorkerUser,
  scopeToClientOrganization
} from '@joonca/utils-auth';
import {Model} from '@mongozest/core';
import createResource from '@mongozest/resource';
import {compose} from 'compose-middleware';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {isArray, isEmpty, isPlainObject, isUndefined} from 'lodash';
import {Decimal128, UpdateQuery} from 'mongodb';
import {
  WORKER_ENROLLMENTS_PROJECTION,
  WORKER_MISSIONS_PROJECTION,
  WORKER_ORGANIZATIONS_PROJECTION,
  WORKER_POSITIONS_PROJECTION,
  WORKER_TIMESHEETS_FILTER,
  WORKER_TIMESHEETS_PROJECTION
} from 'src/config/api';
import {reduceWorkPeriodsDetails} from 'src/models/plugins';
import type {Timesheet} from 'src/typings';
import defaultPlugins from './plugins/defaultPlugins';

const router = createRouter();
export default router;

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
          enrollment: WORKER_ORGANIZATIONS_PROJECTION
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
    const result = await Timesheet.workerValidate(_sid, req.user);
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

createResource('Timesheet', {
  router,
  middleware: compose([requireClientUser, populateUserClient({}), scopeToClientOrganization]),
  plugins: defaultPlugins,
  paths: ['/client/timesheets', '/client/missions/:mission/timesheets']
}).build();

// Admin resource

createResource('Timesheet', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: ['/timesheets', '/missions/:mission/timesheets', '/workers/:worker/timesheets'],
  params: {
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

router.post(
  '/admin/timesheets/migration/1',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const TimesheetModel = db.model('Timesheet');
    const results = (await TimesheetModel.find({})) as Timesheet[];
    const updates = await results.reduce(async (asyncSoFar, timesheet) => {
      const soFar = await asyncSoFar;
      const update: UpdateQuery<Timesheet> = {$set: {}, $unset: {}, $rename: {}};
      // Check migrations
      if (isUndefined(timesheet.wasFullfilled)) {
        Object.assign(update.$set, {wasFullfilled: true});
      }
      if (timesheet.workHours) {
        const details = reduceWorkPeriodsDetails(timesheet.workPeriods);
        Object.assign(update.$set, details);
        Object.assign(update.$unset, {workHours: 1});
      }
      if (timesheet.workBlames && isPlainObject(timesheet.workBlames)) {
        const prevBlames = (timesheet.workBlames as unknown) as Record<string, boolean>;
        const nextBlames = Object.keys(prevBlames).reduce<string[]>((soFar, key) => {
          if (prevBlames[key]) {
            return soFar.concat(key);
          }
          return soFar;
        }, []);
        Object.assign(update.$set, {workBlames: nextBlames, wasBlacklisted: !!prevBlames.wasBlacklisted});
      }
      if (timesheet.workBlames && isArray(timesheet.workBlames)) {
        Object.assign(update.$rename, {workBlames: 'blames'});
      }
      // Apply update
      const cleanUpdate = Object.keys(update).reduce<UpdateQuery<Timesheet>>((soFar, key) => {
        const op = key as keyof UpdateQuery<Timesheet>;
        if (!isEmpty(update[op])) {
          soFar[op] = update[op];
        }
        return soFar;
      }, {} as UpdateQuery<Timesheet>);
      if (isEmpty(cleanUpdate)) {
        return soFar;
      }
      return soFar.concat(await TimesheetModel.updateOne({_id: timesheet._id}, cleanUpdate));
    }, Promise.resolve([]));
    res.json({ok: 1, n: updates.length});
  })
);
