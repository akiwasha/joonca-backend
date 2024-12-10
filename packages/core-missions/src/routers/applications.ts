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
  WORKER_APPLICATIONS_POPULATION,
  WORKER_APPLICATIONS_PROJECTION,
  WORKER_ORGANIZATIONS_PROJECTION,
  WORKER_POSITIONS_PROJECTION
} from 'src/config/api';
import {clientOrganizationPlugin, defaultPlugins} from './plugins';
import {wardenQueue} from '@joonca/service-warden';

const router = createRouter();
export default router;

router.get(
  '/worker/applications',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_id: workerId} = req.user!.worker;
    // const applications = await Application.find(
    //   {worker: workerId},
    //   {projection: {mission: 1, workerStatus: 1, workerStatusDate: 1}, population: {mission: 1}}
    // );
    const applications = await Application.aggregate([
      {
        $match: {worker: workerId, isArchivedByWorker: false, enrollment: undefined}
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

router.get(
  '/worker/applications/:_sid',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    if (!_sid) {
      throw createError(400);
    }

    const filters = [{_sid: req.params._sid}];
    const application = await Application.findOne(
      {$and: filters},
      {
        projection: WORKER_APPLICATIONS_PROJECTION,
        population: WORKER_APPLICATIONS_POPULATION
      }
    );
    res.json(application);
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

router.get(
  '/applications/remindWorkersToConfirmApplications',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    await wardenQueue.add('remindWorkersToConfirmApplications');
    res.send({ok: 1});
  })
);

// Use this to force the application's confirm process, even if the mission is already past the start date
router.get(
  '/applications/:_sid/forceConfirm',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.forceConfirm(_sid);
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
  paths: [
    '/applications',
    '/organizations/:organization/applications',
    '/missions/:mission/applications',
    '/workers/:worker/applications'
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
      const workerSid = await model.otherModel('Worker').lazyIdFromSid(_sid);
      if (!workerSid) {
        throw createError(404);
      }
      return {worker: workerSid};
    }
  }
}).build();
