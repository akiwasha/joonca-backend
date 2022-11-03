import {
  populateUserClient,
  populateUserWorker,
  requireAdminUser,
  requireClientUser,
  requireWorkerUser
} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {has, mapValues, keyBy, omit, create, pick, isEmpty} from 'lodash';
import {CLIENT_WORKER_PROJECTION, CLIENT_WORKER_USER_PROJECTION} from 'src/config/api';
import {defaultPlugins, getClientWorkerStatsFacet, getClientWorkerStatsFacetForOrganization} from './plugins';
import {ObjectId} from '@mongozest/core';
import {parseQueryParams} from '@joonca/utils-server';

const router = createRouter();
export default router;

router.get(
  '/workers/me',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const workerProfile = await Worker.getProfile(req.user!._id, req.user!.worker!._id, req.query);
    res.json(workerProfile);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user!.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);

router.patch(
  '/workers/me',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const updatedWorker = await Worker.updateWorker(req.body, req.user!._id, req.user!.worker!._id);
    res.json(updatedWorker);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user!.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);

// Patch user
router.patch(
  '/workers/me/user',
  requireWorkerUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const result = await Worker.updateUser(req.body, req.user!._id);
    res.json(result);
  })
);

router.post(
  '/workers/createProfile',
  requireWorkerUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const createdWorker = await Worker.createProfile(req.body, req.user!._id);
    res.json(createdWorker);
  })
);

router.post(
  '/workers/updateProfile',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const updatedWorker = await Worker.updateProfile(req.body, req.user!._id, req.user!.worker!._id);
    res.json(updatedWorker);
  })
);

// Client resource

router.get(
  '/client/workers',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const Invitation = db.model('Invitation');
    const {organization: organizationId} = req.user!.client;
    const {sort, limit, filter, projection, population} = req.query;
    const workerProjection = projection
      ? pick(JSON.parse(projection), Object.keys(CLIENT_WORKER_PROJECTION))
      : CLIENT_WORKER_PROJECTION;

    const workerUserPopulation = population
      ? pick(JSON.parse(population).user, Object.keys(CLIENT_WORKER_USER_PROJECTION))
      : CLIENT_WORKER_USER_PROJECTION;
    // const applications = await Application.find(
    //   {worker: workerId},
    //   {projection: {mission: 1, workerStatus: 1, workerStatusDate: 1}, population: {mission: 1}}
    // );
    const applications = await Application.aggregate([
      {
        $match: {organization: organizationId}
      },
      {$sort: {createdAt: -1}},
      {
        $group: {
          _id: '$worker',
          applicationCount: {$sum: 1},
          firstApplicationDate: {$min: '$createdAt'},
          lastApplicationDate: {$min: '$createdAt'}
        }
      },
      {
        $lookup: {
          from: 'workers',
          localField: '_id',
          foreignField: '_id',
          as: 'workers'
        }
      },
      {
        $project: {
          worker: {$arrayElemAt: ['$workers', 0]},
          applicationCount: 1,
          firstApplicationDate: 1,
          lastApplicationDate: 1,
          enrollmentCount: 1,
          firstEnrollmentDate: 1,
          lastEnrollmentDate: 1
        }
      },
      {$sort: {firstApplicationDate: -1}},
      {
        $replaceRoot: {newRoot: {$mergeObjects: ['$$ROOT', '$worker']}}
      },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'users'
        }
      },
      {
        $addFields: {
          user: {$arrayElemAt: ['$users', 0]}
        }
      },
      {
        $project: {
          ...workerProjection,
          user: workerUserPopulation
        }
      }
    ]);
    //@TODO push the invitations in the response (only those not related to any workers present in applications)
    const invitations = await Invitation.find({organization: organizationId});
    // Remove invitations linked to workers already in applications list
    const applicationWorkerIds = applications.map((app) => app._id.toString());
    console.log({applicationWorkerIds});
    const filteredInvitations = invitations.filter((invitation) => {
      if (invitation.worker) {
        return !applicationWorkerIds.includes(invitation.worker._id.toString());
      }
      return invitation;
    });
    console.log({filteredInvitations});
    const formattedInvitations = filteredInvitations.map((item) => {
      if (item.worker) {
        return {
          _id: item._id,
          _sid: item.worker._sid,
          gender: item.worker.gender,
          nationality: item.worker.nationality,
          user: {
            phoneNumber: item.user.phoneNumber,
            isBlocked: item.user.isBlocked,
            firstName: item.user.firstName,
            lastName: item.user.lastName,
            avatar: item.user.avatar
          },
          createdAt: item.createdAt
        };
      } else {
        return {
          _id: item._id,
          _sid: item._id,
          gender: 'unknown',
          nationality: '',
          user: {
            phoneNumber: '',
            isBlocked: false,
            firstName: item.email,
            lastName: '',
            avatar: ''
          },
          createdAt: item.createdAt
        };
      }
    });
    const combinedResult = [...applications, ...formattedInvitations];
    res.json(combinedResult);
    // const one =  [ 63512af767dcc6e13080e709, 6336cc45d22f69d9fa3cae89 ]
  })
);

router.get(
  '/client/workers/stats',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {organization: organizationId} = req.user!.client;
    // const applications = await Application.find(
    //   {worker: workerId},
    //   {projection: {mission: 1, workerStatus: 1, workerStatusDate: 1}, population: {mission: 1}}
    // );
    const results = await Application.aggregate([
      {
        $match: {organization: organizationId}
      },
      {$sort: {createdAt: -1}},
      {
        $group: {
          _id: '$worker',
          applicationCount: {$sum: 1},
          confirmedApplicationCount: {
            $sum: {
              $cond: [{$eq: ['$workerStatus', 'confirmed']}, 1, 0]
            }
          },
          firstApplicationDate: {$min: '$createdAt'},
          lastApplicationDate: {$max: '$createdAt'}
        }
      },
      {
        $lookup: {
          from: 'workers',
          localField: '_id',
          foreignField: '_id',
          as: 'workers'
        }
      },
      // {
      //   $match: {
      //     'workers._sid': {$eq: 'tNMFJxGxo'}
      //   }
      // },
      {
        $facet: getClientWorkerStatsFacetForOrganization(organizationId)
      }
    ]);
    if (!results.length) {
      throw createError(400);
    }
    const stats = mapValues(results[0], (value) => keyBy(value, 'worker'));
    const sanitizedStats = Object.keys(stats.workerStats).reduce<Record<string, unknown>>((soFar, id) => {
      soFar[id] = {
        ...omit(stats.workerStats[id], 'worker'),
        ...omit(stats.applicationStats[id], 'worker'),
        ...omit(stats.enrollmentStats[id], 'worker'),
        ...omit(stats.timesheetStats[id], 'worker'),
        ...omit(stats.invoiceStats[id], 'worker')
      };
      return soFar;
    }, {});
    res.json(sanitizedStats);
    // .res
    //   .json());
  })
);

router.get(
  '/client/workers/:worker',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const workerModel = db.model('Worker');
    const {worker: paramId} = req.params;
    const id = await workerModel.lazyIdFromSid(paramId);
    const worker = await workerModel.findById(id, {
      projection: CLIENT_WORKER_PROJECTION,
      population: {user: CLIENT_WORKER_USER_PROJECTION}
    });
    if (!worker) {
      throw createError(404);
    }
    // @TODO check existing link/application?
    res.json(worker);
  })
);

router.get(
  '/client/workers/:worker/stats',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const applicationModel = db.model('Application');
    const workerModel = db.model('Worker');
    const {organization: organizationId} = req.user!.client;
    const {worker: paramId} = req.params;
    const id = await workerModel.lazyIdFromSid(paramId);
    const results = await applicationModel.aggregate([
      {
        $match: {organization: organizationId, worker: id}
      },
      {$sort: {createdAt: -1}},
      {
        $group: {
          _id: '$worker',
          applicationCount: {$sum: 1},
          confirmedApplicationCount: {
            $sum: {
              $cond: [{$eq: ['$workerStatus', 'confirmed']}, 1, 0]
            }
          },
          firstApplicationDate: {$min: '$createdAt'},
          lastApplicationDate: {$max: '$createdAt'}
        }
      },
      {
        $lookup: {
          from: 'workers',
          localField: '_id',
          foreignField: '_id',
          as: 'workers'
        }
      },
      {
        $facet: getClientWorkerStatsFacetForOrganization(organizationId)
      },
      {
        $project: {
          workerStats: {$first: '$workerStats'},
          applicationStats: {$first: '$applicationStats'},
          enrollmentStats: {$first: '$enrollmentStats'},
          timesheetStats: {$first: '$timesheetStats'},
          invoiceStats: {$first: '$invoiceStats'}
        }
      }
    ]);
    if (!results.length) {
      throw createError(400);
    }
    const stats = results[0];
    const sanitizedStats = {
      ...omit(stats.workerStats, 'worker'),
      ...omit(stats.applicationStats, 'worker'),
      ...omit(stats.enrollmentStats, 'worker'),
      ...omit(stats.timesheetStats, 'worker'),
      ...omit(stats.invoiceStats, 'worker')
    };
    res.json(sanitizedStats);
  })
);

router.post(
  '/client/workers/:_sid/block',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid} = req.params;
    const result = await Worker.clientBlock(_sid, req.user);
    res.json(result);
  })
);

router.post(
  '/client/workers/:_sid/unblock',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid} = req.params;
    const result = await Worker.clientUnblock(_sid, req.user);
    res.json(result);
  })
);

router.post(
  '/client/workers/:_sid/favor',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid} = req.params;
    const result = await Worker.clientFavor(_sid, req.user);
    res.json(result);
  })
);

router.post(
  '/client/workers/:_sid/unfavor',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid} = req.params;
    const result = await Worker.clientUnfavor(_sid, req.user);
    res.json(result);
  })
);

router.post(
  '/client/workers/invite',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Client = db.model('Client');
    const result = await Client.inviteWorkers(req.body, req.user);
    res.json(result);
  })
);

// Admin resource

router.get(
  '/workers/:_sid/user',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid: invoiceSid} = req.params;
    const worker = await Worker.findOne({_sid: invoiceSid}, {projection: {user: 1}, population: {user: 1}});
    if (!has(worker, 'user')) {
      throw createError(404);
    }
    res.json(worker.user);
  })
);

router.get(
  '/workers/:_sid/devices',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid: invoiceSid} = req.params;
    const worker = await Worker.findOne({_sid: invoiceSid}, {projection: {user: 1}, population: {user: 1}});
    if (!has(worker, 'user')) {
      throw createError(404);
    }
    const Device = db.model('Device');
    const query = parseQueryParams(req.query);
    const devices = await Device.find({_id: {$in: worker.user.devices}}, query);
    res.json(devices);
  })
);

router.get(
  '/workers/:_sid/avatar',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid: invoiceSid} = req.params;
    const worker = await Worker.findOne({_sid: invoiceSid}, {projection: {user: 1}, population: {user: {avatar: 1}}});
    if (!has(worker, 'user.avatar')) {
      throw createError(404);
    }
    if (req.hostname !== 'localhost') {
      res.redirect(303, `${req.hostname.replace('api', 'storage')}/files/contents/${worker.user.avatar}`);
      return;
    }
    res.redirect(303, `/storage/files/contents/${worker.user.avatar}`);
    return;
  })
);

router.get(
  '/workers/stats',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {filter, limit = 2000} = req.query;
    // const applications = await Application.find(
    //   {worker: workerId},
    //   {projection: {mission: 1, workerStatus: 1, workerStatusDate: 1}, population: {mission: 1}}
    // );
    // d({filter, limit});
    // const match =
    //   filter && filter !== '{}'
    //     ? [
    //         {
    //           $match: JSON.parse(filter as string)
    //         }
    //       ]
    //     : [];
    const results = await Application.aggregate([
      {$limit: parseInt(limit as string, 10)},
      {$sort: {createdAt: -1}},
      {
        $group: {
          _id: '$worker',
          applicationCount: {$sum: 1},
          confirmedApplicationCount: {
            $sum: {
              $cond: [{$eq: ['$workerStatus', 'confirmed']}, 1, 0]
            }
          },
          firstApplicationDate: {$min: '$createdAt'},
          lastApplicationDate: {$max: '$createdAt'}
        }
      },
      {
        $lookup: {
          from: 'workers',
          localField: '_id',
          foreignField: '_id',
          as: 'workers'
        }
      },
      // {
      //   $match: {
      //     'workers._sid': {$eq: 'tNMFJxGxo'}
      //   }
      // },
      {
        $facet: getClientWorkerStatsFacet()
      }
    ]);
    if (!results.length) {
      throw createError(400);
    }
    const stats = mapValues(results[0], (value) => keyBy(value, 'worker'));
    const sanitizedStats = Object.keys(stats.workerStats).reduce<Record<string, unknown>>((soFar, id) => {
      soFar[id] = {
        ...omit(stats.workerStats[id], 'worker'),
        ...omit(stats.applicationStats[id], 'worker'),
        ...omit(stats.enrollmentStats[id], 'worker'),
        ...omit(stats.timesheetStats[id], 'worker'),
        ...omit(stats.invoiceStats[id], 'worker')
      };
      return soFar;
    }, {});
    res.json(sanitizedStats);
    // .res
    //   .json());
  })
);

router.get(
  '/workers/:worker/stats',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const applicationModel = db.model('Application');
    const workerModel = db.model('Worker');
    const {worker: paramId} = req.params;
    const id = await workerModel.lazyIdFromSid(paramId);
    const results = await applicationModel.aggregate([
      {
        $match: {worker: id}
      },
      {$sort: {createdAt: -1}},
      {
        $group: {
          _id: '$worker',
          applicationCount: {$sum: 1},
          confirmedApplicationCount: {
            $sum: {
              $cond: [{$eq: ['$workerStatus', 'confirmed']}, 1, 0]
            }
          },
          firstApplicationDate: {$min: '$createdAt'},
          lastApplicationDate: {$max: '$createdAt'}
        }
      },
      {
        $lookup: {
          from: 'workers',
          localField: '_id',
          foreignField: '_id',
          as: 'workers'
        }
      },
      {
        $facet: getClientWorkerStatsFacet()
      },
      {
        $project: {
          workerStats: {$first: '$workerStats'},
          applicationStats: {$first: '$applicationStats'},
          enrollmentStats: {$first: '$enrollmentStats'},
          timesheetStats: {$first: '$timesheetStats'},
          invoiceStats: {$first: '$invoiceStats'}
        }
      }
    ]);
    if (!results.length) {
      throw createError(400);
    }
    const stats = results[0];
    const sanitizedStats = {
      ...omit(stats.workerStats, 'worker'),
      ...omit(stats.applicationStats, 'worker'),
      ...omit(stats.enrollmentStats, 'worker'),
      ...omit(stats.timesheetStats, 'worker'),
      ...omit(stats.invoiceStats, 'worker')
    };
    res.json(sanitizedStats);
  })
);

// @TODO
createResource('Worker', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
