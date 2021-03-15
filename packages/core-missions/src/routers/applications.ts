import {
  populateUserClient,
  populateUserWorker,
  requireAdminUser,
  requireClientUser,
  requireWorkerUser
} from '@joonca/utils-auth';
import {Model} from '@mongozest/core';
import createResource from '@mongozest/resource';
import {compose} from 'compose-middleware';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {Decimal128} from 'mongodb';
import {
  WORKER_APPLICATIONS_PROJECTION,
  WORKER_ORGANIZATIONS_PROJECTION,
  WORKER_POSITIONS_PROJECTION
} from 'src/config/api';
import {clientOrganizationPlugin, defaultPlugins} from './plugins';

const router = createRouter();
export default router;

router.get(
  '/worker/applications',
  requireWorkerUser,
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
        $addFields: {
          mission: {$arrayElemAt: ['$missions', 0]},
          position: {$arrayElemAt: ['$positions', 0]},
          organization: {$arrayElemAt: ['$organizations', 0]}
        }
      },
      {
        $project: {
          ...WORKER_APPLICATIONS_PROJECTION,
          // mission: WORKER_MISSIONS_PROJECTION,
          mission: 1,
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION
        }
      },
      {
        $project: {
          ...WORKER_APPLICATIONS_PROJECTION,
          mission: {$mergeObjects: ['$mission', {position: '$position'}, , {organization: '$organization'}]},
          position: WORKER_POSITIONS_PROJECTION,
          organization: WORKER_ORGANIZATIONS_PROJECTION
        }
      }
      // {
      //   $replaceRoot: {newRoot: {$mergeObjects: [{$arrayElemAt: ['$missions', 0]}, '$$ROOT']}}
      // }

      // { $lookup: { from: 'roles', localField: 'grantedRequesters.role', foreignField: '_id', as: '_resultingRolesArray' } }, { $addFields: { 'grantedRequesters.role': { $arrayElemAt: ['$_resultingRolesArray', 0] } } },
      // {
      //   $facet: {
      //     mission: [
      //       {
      //         $lookup: {
      //           from: 'missions',
      //           localField: 'mission',
      //           foreignField: '_id',
      //           as: 'mission'
      //         }
      //       }
      //       // {
      //       //   $project: WORKER_MISSIONS_PROJECTION
      //       // }
      //     ],
      //     position: [
      //       {
      //         $lookup: {
      //           from: 'positions',
      //           localField: 'position',
      //           foreignField: '_id',
      //           as: 'position'
      //         }
      //       },
      //       {
      //         $project: WORKER_POSITIONS_PROJECTION
      //       }
      //     ],
      //     organization: [
      //       {
      //         $lookup: {
      //           from: 'organizations',
      //           localField: 'organization',
      //           foreignField: '_id',
      //           as: 'organization'
      //         }
      //       },
      //       {
      //         $project: WORKER_ORGANIZATIONS_PROJECTION
      //       }
      //     ]
      //   }
      // }

      // {
      //   $project: {
      //     ...WORKER_APPLICATIONS_PROJECTION,
      //     mission: {$arrayElemAt: ['$application_mission', 0]},
      //     position: {$arrayElemAt: ['$application_mission_position', 0]}
      //   }
      // },
      // {
      //   $project: {
      //     ...WORKER_APPLICATIONS_PROJECTION,
      //     mission: 1,
      //     position: WORKER_POSITIONS_PROJECTION
      //   }
      // }
    ]);
    applications.forEach((application) => {
      const {salary} = application.mission;
      if (salary instanceof Decimal128) {
        application.mission.salary = parseFloat(salary.toString());
      }
    });
    res.json(applications);
  })
);

// Worker API

router.post(
  '/worker/applications/:_sid/cancel',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.workerCancel(_sid, req.user);
    res.json(result);
  })
);

router.post(
  '/worker/applications/:_sid/confirm',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.workerConfirm(_sid, req.user);
    res.json(result);
  })
);

router.post(
  '/worker/applications/:_sid/archive',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.workerArchive(_sid, req.user);
    res.json(result);
  })
);

// Admin API

router.post(
  ['/applications/:_sid/accept', '/missions/:mission/applications/:_sid/accept'],
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.clientAccept(_sid, req.user);
    res.json(result);
  })
);

router.post(
  ['/applications/:_sid/reject', '/missions/:mission/applications/:_sid/reject'],
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.clientReject(_sid, req.user);
    res.json(result);
  })
);

router.post(
  ['/applications/:_sid/terminate', '/missions/:mission/applications/:_sid/terminate'],
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid: applicationSid} = req.params;
    const result = await Application.terminate(applicationSid, req.user);
    res.json(result);
  })
);

router.post(
  ['/applications/:_sid/revert', '/missions/:mission/applications/:_sid/revert'],
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid: applicationSid} = req.params;
    const result = await Application.revert(applicationSid, req.user);
    res.json(result);
  })
);

// Client resource

createResource('Application', {
  router,
  middleware: compose([requireClientUser, populateUserClient({})]),
  plugins: [...defaultPlugins, clientOrganizationPlugin],
  paths: ['/client/applications', '/client/missions/:mission/applications']
}).build();

router.post(
  ['/client/applications/:_sid/accept', '/client/missions/:mission/applications/:_sid/accept'],
  requireClientUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.clientAccept(_sid, req.user);
    res.json(result);
  })
);

router.post(
  ['/client/applications/:_sid/reject', '/client/missions/:mission/applications/:_sid/reject'],
  requireClientUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.clientReject(_sid, req.user);
    res.json(result);
  })
);

// Admin resource

createResource('Application', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: ['/applications', '/missions/:mission/applications', '/workers/:worker/applications'],
  params: {
    mission: async (_sid: string, model: Model) => {
      const missionId = await model.otherModel('Mission').lazyIdFromSid(_sid);
      if (!missionId) {
        throw createError(404);
      }
      return {mission: missionId};
    },
    worker: async (_sid: string, model: Model) => {
      const workerSid = await model.otherModel('Worker').lazyIdFromSid(_sid);
      if (!workerSid) {
        throw createError(404);
      }
      return {worker: workerSid};
    }
  }
}).build();
