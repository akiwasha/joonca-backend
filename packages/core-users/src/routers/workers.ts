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
import {has, mapValues, keyBy, omit, pick} from 'lodash';
import {CLIENT_WORKER_PROJECTION, CLIENT_WORKER_USER_PROJECTION} from 'src/config/api';
import {
  defaultPlugins,
  getAdminWorkerStatsFacet,
  getClientWorkerStatsFacet,
  getClientWorkerStatsFacetForOrganization
} from './plugins';
import {ObjectId} from '@mongozest/core';
import {parseQueryParams} from '@joonca/utils-server';
import {wardenQueue} from '@joonca/service-warden';
import log from 'src/utils/logger';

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

router.post(
  '/workers/legalEntity',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const siretDetails = await Worker.getLegalEntityDetails(req.body.siren);
    res.json(siretDetails);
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
    //**Add the invitations data in the response (only those not related to any workers present in applications)**
    //@TODO refactor into aggregation to get gender, nationality, phoneNumber, isBlocked, firstName, lastName, avatar
    const invitations = await Invitation.aggregate([
      {
        $match: {organization: organizationId}
      },
      {
        $lookup: {
          from: 'workers',
          localField: 'worker',
          foreignField: '_id',
          as: 'workerData'
        }
      },
      {
        $unwind: {
          path: '$workerData',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'user',
          foreignField: '_id',
          as: 'userData'
        }
      },
      {
        $unwind: {
          path: '$userData',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 1,
          _sid: 1,
          organization: 1,
          email: 1,
          user: 1,
          worker: 1,
          createdBy: 1,
          createdAt: 1,
          updatedAt: 1,
          status: 1,
          statusDate: 1,
          workerStatus: 1,
          clientStatus: 1,
          'workerData._sid': 1,
          'workerData.gender': 1,
          'workerData.nationality': 1,
          'workerData.homePlace': 1,
          'workerData.legalEntity': 1,
          'workerData.legalIdentity': 1,
          'userData.phoneNumber': 1,
          'userData.isBlocked': 1,
          'userData.firstName': 1,
          'userData.lastName': 1,
          'userData.avatar': 1
        }
      }
    ]);
    // const invitations = await Invitation.find({organization: organizationId});
    //get the worker ids present in the applications list
    const applicationWorkerIds = applications.map((app) => app._id.toString());
    // Remove invitations linked to workers already in applications list
    const filteredInvitations = invitations.filter((invitation) => {
      if (invitation.worker) {
        return !applicationWorkerIds.includes(invitation.worker.toString());
      }
      return invitation;
    });
    const formattedInvitations = filteredInvitations.map((item) => {
      if (item.worker) {
        return {
          _id: item.worker,
          _sid: item.workerData._sid,
          gender: item.workerData.gender,
          nationality: item.workerData.nationality,
          homePlace: item.workerData.homePlace,
          legalEntity: item.workerData.legalEntity,
          legalIdentity: item.workerData.legalIdentity,
          user: {
            phoneNumber: item.userData.phoneNumber,
            isBlocked: item.userData.isBlocked,
            firstName: item.userData.firstName,
            lastName: item.userData.lastName,
            avatar: item.userData.avatar
          },
          createdAt: item.createdAt
        };
      } else {
        return {
          _id: item._id + 'pending-invitation',
          _sid: item._sid + 'pending-invitation',
          gender: 'unknown',
          nationality: 'unknown',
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
  })
);

router.get(
  '/client/workers/stats',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const Invitation = db.model('Invitation');
    const {organization: organizationId} = req.user!.client;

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

    //** Adding the sanitizedInvitedWorkersStats workers stats IF they are not already in sanitizedStats **
    const invitations = await Invitation.aggregate([
      {
        $match: {
          organization: organizationId
        }
      },
      {
        $lookup: {
          from: 'workers',
          localField: 'worker',
          foreignField: '_id',
          as: 'workerData'
        }
      },
      {
        $unwind: {
          path: '$workerData',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 1,
          _sid: 1,
          organization: 1,
          email: 1,
          user: 1,
          worker: 1,
          createdBy: 1,
          createdAt: 1,
          updatedAt: 1,
          status: 1,
          statusDate: 1,
          workerStatus: 1,
          clientStatus: 1,
          'workerData._sid': 1,
          'workerData.whitelistedOrganizations': 1,
          'workerData.blacklistedOrganizations': 1
        }
      }
    ]);
    //get the worker ids present in the applications list
    const applicationWorkerIds = Object.keys(sanitizedStats);
    //filter existing workers stats and raw email invites (ie users with no joonca accounts)
    const filteredInvitations = invitations.filter((invitation) => {
      if (invitation.worker) {
        return !applicationWorkerIds.includes(invitation.worker.toString());
      }
    });
    //format invitedWorkersStats according to sanitizedStats format
    const invitedWorkers = keyBy(filteredInvitations, 'worker');

    const sanitizedInvitedWorkersStats = Object.keys(invitedWorkers).reduce<Record<string, unknown>>((soFar, id) => {
      const blacklistedOrganizations = invitedWorkers[id].workerData.blacklistedOrganizations?.map((org: ObjectId) =>
        org.toString()
      );
      const whitelistedOrganizations = invitedWorkers[id].workerData.whitelistedOrganizations?.map((org: ObjectId) =>
        org.toString()
      );
      soFar[id] = {
        _sid: invitedWorkers[id].workerData._sid,
        isBlacklisted: blacklistedOrganizations?.includes(organizationId.toString()) ? true : false,
        isWhitelisted: whitelistedOrganizations?.includes(organizationId.toString()) ? true : false
      };
      return soFar;
    }, {});

    const combinedResult = {...sanitizedStats, ...sanitizedInvitedWorkersStats};
    res.json(combinedResult);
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

router.post(
  '/client/workers/:_sid/addWorkplaceRole',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid: workerSid} = req.params;
    const result = await Worker.clientAddsWorkplaceRole(workerSid, req.user, req.body);
    res.json(result);
  })
);

router.patch(
  '/client/workers/:_sid/updateWorkplaceRole',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid: workerSid} = req.params;
    const result = await Worker.clientUpdatesWorkplaceRole(workerSid, req.user, req.body);
    res.json(result);
  })
);

router.delete(
  '/client/workers/:_sid/deleteWorkplaceRole',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const {_sid: workerSid} = req.params;
    const result = await Worker.clientDeletesWorkplaceRole(workerSid, req.user);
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
    const Worker = db.model('Worker');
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
    const applicationAggregationResults = await Application.aggregate([
      {$sort: {createdAt: -1}},
      {$limit: parseInt(limit as string, 10)},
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

    const workerDevicesAggregationResults = await Worker.aggregate([
      {$sort: {createdAt: -1}},
      {$limit: parseInt(limit as string, 10)},
      {
        $facet: getAdminWorkerStatsFacet()
      }
    ]);

    if (!applicationAggregationResults.length || !workerDevicesAggregationResults.length) {
      throw createError(400);
    }

    const workerWorkActivityStats = mapValues(applicationAggregationResults[0], (value) => keyBy(value, 'worker'));
    const workerLastSeenStats = mapValues(workerDevicesAggregationResults[0], (value) => keyBy(value, 'worker'));

    const sanitizedStats = Object.keys(workerLastSeenStats.devicesStats).reduce<Record<string, unknown>>(
      (soFar, id) => {
        soFar[id] = {
          ...omit(workerWorkActivityStats.workerStats[id], 'worker'),
          ...omit(workerWorkActivityStats.applicationStats[id], 'worker'),
          ...omit(workerWorkActivityStats.enrollmentStats[id], 'worker'),
          ...omit(workerWorkActivityStats.timesheetStats[id], 'worker'),
          ...omit(workerWorkActivityStats.invoiceStats[id], 'worker'),
          ...omit(workerLastSeenStats.devicesStats[id], 'worker')
        };
        return soFar;
      },
      {}
    );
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

router.post(
  '/workers/additionalCompanyInfo',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {workerSid} = req.body;
    await wardenQueue.add('fetchAdditionalCompanyInfo', {workerSid});
    res.json({ok: 1});
  })
);

// @TODO
createResource('Worker', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
