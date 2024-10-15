import type {Application, Enrollment, ExpenseReport, Invoice, Mission, Timesheet} from '@joonca/typings';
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
import {groupBy, map, mapValues, pick} from 'lodash';
import {throttle} from 'lodash';
import {
  PUBLIC_MISSIONS_FILTER,
  PUBLIC_MISSIONS_POPULATION,
  PUBLIC_MISSIONS_PROJECTION,
  PUBLIC_MISSIONS_THROTTLE,
  WORKER_MISSIONS_FILTER,
  WORKER_MISSIONS_POPULATION,
  WORKER_MISSIONS_PROJECTION,
  WORKER_POSITIONS_PROJECTION
} from 'src/config/api';
import {clientMissionPlugin, clientOrganizationPlugin, defaultPlugins, missionLocationPlugin} from './plugins';
import {parseQueryParams} from '@joonca/utils-server';
import {pickBy} from 'lodash';
import {integrateCarrefourData} from '@joonca/service-warden/src/queues/warden/workers';

const router = createRouter();
export default router;

// Public API

const findThrottledPublicMissions = throttle(async (db) => {
  const Mission = db.model('Mission') as Model<Mission>;
  const missions = await Mission.find(PUBLIC_MISSIONS_FILTER(), {
    projection: PUBLIC_MISSIONS_PROJECTION,
    population: PUBLIC_MISSIONS_POPULATION
  });
  return missions;
}, PUBLIC_MISSIONS_THROTTLE);

router.get(
  '/public/missions',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const missions = await findThrottledPublicMissions(db);
    res.json(missions);
  })
);

router.get(
  '/public/missions/:_sid',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const mission = await Mission.findOne(
      {...PUBLIC_MISSIONS_FILTER, _sid: req.params._sid},
      {
        projection: PUBLIC_MISSIONS_PROJECTION,
        population: PUBLIC_MISSIONS_POPULATION
      }
    );
    res.json(mission);
  })
);

// Worker API

router.get(
  '/worker/missions',
  requireWorkerUser,
  populateUserWorker({_id: 1, blacklistedOrganizations: 1, whitelistedOrganizations: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const query = parseQueryParams(req.query);

    const Application = db.model('Application');
    // Filter out mission with applications
    const missionIds = await Application.distinct('mission', {user: req.user!._id});
    const {textSearch = ''} = query?.filter || {};
    if (textSearch) {
      const Position = db.model('Position');
      const positions = await Position.find(
        {isDraft: false, name: {$regex: textSearch, $options: 'i'}},
        {projection: WORKER_POSITIONS_PROJECTION}
      );
      query.filter.position = {$in: map(positions, '_id')};
      delete query.filter.textSearch;
    }
    const filters = [...WORKER_MISSIONS_FILTER({...req?.user?.worker, ...query.filter}), {_id: {$nin: missionIds}}];

    const missions = await Mission.find(
      {$and: filters},
      {
        projection: whitelistKeys(WORKER_MISSIONS_PROJECTION, query.projection),
        population: whitelistPopulation(WORKER_MISSIONS_POPULATION, query.population)
      }
    );
    res.json(missions);
  })
);

const whitelistKeys = (base: Record<string, unknown>, query?: Record<string, unknown>): Record<string, unknown> => {
  if (!query) {
    return base;
  }
  const whitelist = Object.keys(base);
  return pickBy(query, (value, key) => whitelist.includes(key));
};
// @TODO safeguard one level down
const whitelistPopulation = (
  base: Record<string, 1 | Record<string, number>>,
  query?: Record<string, 1 | Record<string, number>>
) => {
  const result = whitelistKeys(base, query);
  return mapValues(result, (value, key) => {
    const baseKeys = base[key];
    // base whitelist all keys
    if (baseKeys === 1) {
      return value;
    }
    // query asks for all keys
    if (value === 1) {
      return baseKeys;
    }
    // whitelist one level down
    return whitelistKeys(baseKeys, value);
  });
};

router.get(
  '/worker/missions/:_sid',
  requireWorkerUser,
  populateUserWorker({_id: 1, blacklistedOrganizations: 1, whitelistedOrganizations: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const query = parseQueryParams(req.query);
    const {_sid} = req.params;
    if (!_sid) {
      throw createError(400);
    }

    // @TODO blacklist safeguards?

    const filters = [...WORKER_MISSIONS_FILTER(req.user.worker), {_sid: req.params._sid}];
    const mission = await Mission.findOne(
      {$and: filters},
      {
        projection: whitelistKeys(WORKER_MISSIONS_PROJECTION, query.projection),
        population: whitelistPopulation(WORKER_MISSIONS_POPULATION, query.population)
      }
    );
    res.json(mission);
  })
);

router.post(
  '/worker/missions/:_sid/apply',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res, next) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid: missionSid} = req.params;
    try {
      const application = await Application.workerApply(missionSid, req.user);
      res.json(application);
    } catch (err) {
      // @NOTE gracefully handle duplicate applications
      const {errmsg = ''} = err;
      if (errmsg.startsWith('E11000')) {
        next(createError(409, `An application already exists`));
        return;
      }
      throw err;
    }
  })
);

// Admin API

router.post(
  '/missions/:_sid/cancel',
  requireAdminUser, // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.cancel(missionSid, req.user);
    res.json(result);
  })
);

router.post(
  '/missions/:_sid/end',
  requireAdminUser, // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.end(missionSid, req.user);
    res.json(result);
  })
);

router.post(
  '/missions/:_sid/publish',
  requireAdminUser, // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.publish(missionSid, req.user);
    res.json(result);
  })
);

router.post(
  '/missions/:_sid/terminate',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.terminate(missionSid, req.user);
    res.json(result);
  })
);

router.post(
  '/missions/:_sid/schedule',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.schedule(missionSid, req.user);
    res.json(result);
  })
);

router.post(
  '/missions/:_sid/reschedule',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.reschedule(missionSid, req.body, req.user);
    res.json(result);
  })
);

router.post(
  '/missions/:_sid/sanitize',
  requireAdminUser, // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.sanitize(missionSid, req.user);
    res.json(result);
  })
);

// Client resource

// router.post(
//   '/client/missions',
//   requireClientUser,
//   populateUserClient({}),
//   scopeToClientOrganization,
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const Mission = db.model('Mission');
//     const result = await Mission.clientCreate(req.body, req.user);
//     res.json(result);
//   })
// );

router.get(
  '/client/missions/:_sid/count',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {_sid: missionSid} = req.params;
    const missionModel = db.model('Mission');
    // const applications = await Application.find(
    //   {worker: workerId},
    //   {projection: {mission: 1, workerStatus: 1, workerStatusDate: 1}, population: {mission: 1}}
    // );
    const results = await missionModel.aggregate([
      {
        $match: {_sid: missionSid}
      },
      {
        $project: {_id: 1}
      },
      {
        $facet: {
          applications: [
            {
              $lookup: {
                from: 'applications',
                localField: '_id',
                foreignField: 'mission',
                as: 'applications'
              }
            }
            // {$project: {count: {$size: '$applications'}}}
          ],
          enrollments: [
            {
              $lookup: {
                from: 'enrollments',
                localField: '_id',
                foreignField: 'mission',
                as: 'enrollments'
              }
            }
            // {$project: {count: {$size: '$enrollments'}}}
          ],
          timesheets: [
            {
              $lookup: {
                from: 'timesheets',
                localField: '_id',
                foreignField: 'mission',
                as: 'timesheets'
              }
            }
            // {$project: {count: {$size: '$timesheets'}}}
          ]
        }
      },
      {
        $project: {
          applications: {$arrayElemAt: ['$applications', 0]},
          enrollments: {$arrayElemAt: ['$enrollments', 0]},
          timesheets: {$arrayElemAt: ['$timesheets', 0]}
        }
      },
      {
        $project: {
          applications: '$applications.applications',
          enrollments: '$enrollments.enrollments',
          timesheets: '$timesheets.timesheets'
        }
      }
    ]);
    if (!results.length) {
      throw createError(404);
    }
    const counts = ['applications', 'enrollments', 'timesheets'].reduce((soFar, key) => {
      const grouped = groupBy(results[0][key], 'status');
      soFar[key] = Object.keys(grouped).reduce(
        (soFar, status) => {
          soFar[status] = grouped[status].map((value) => value._sid);
          return soFar;
        },
        {count: results[0][key].length}
      );
      return soFar;
    }, {});
    res.json({_sid: missionSid, ...counts});
  })
);

router.post(
  '/client/missions/:_sid/cancel',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.cancel(missionSid, req.user, {organization: req.user!.client.organization});
    res.json(result);
  })
);

router.post(
  '/client/missions/:_sid/publish',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.publish(missionSid, req.user, {organization: req.user!.client.organization});
    res.json(result);
  })
);

router.post(
  '/client/missions/:_sid/schedule',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.schedule(missionSid, req.user, {organization: req.user!.client.organization});
    res.json(result);
  })
);

router.post(
  '/client/missions/:_sid/reschedule',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.reschedule(missionSid, req.body, req.user);
    res.json(result);
  })
);

router.post(
  '/client/missions/:_sid/invite',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const {worker} = req.body;
    const result = await Mission.invite(missionSid, worker, req.user, {organization: req.user!.client.organization});
    res.json(result);
  })
);

router.post(
  '/client/missions/:_sid/duplicate',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const {_sid: missionSid} = req.params;
    const result = await Mission.duplicate(missionSid, req.user, {organization: req.user!.client.organization});
    res.json(result);
  })
);

router.get(
  '/client/dashboard',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {_sid: missionSid} = req.params;
    const missionModel = db.model('Mission');
    const applicationModel = db.model('Application');
    const enrollmentModel = db.model('Enrollment');
    const timesheetModel = db.model('Timesheet');
    const expenseReportModel = db.model('ExpenseReport');
    const invoiceModel = db.model('Invoice');
    //Missions stats
    const scheduledMissions: Mission[] = await missionModel.find(
      {organization: req.user!.client.organization, status: 'scheduled'},
      {projection: {status: 1, _sid: 1, startsAt: 1}}
    );
    const missionsResult = {
      missions: {
        count: scheduledMissions.length,
        scheduled: scheduledMissions.filter((mission) => mission.status === 'scheduled').map((mission) => mission._sid),
        started: scheduledMissions
          .filter((mission) => mission.status === 'scheduled' && mission.startsAt < new Date())
          .map((mission) => mission._sid)
      }
    };
    // Applications stats
    const pendingApplications: Application[] = await applicationModel.find(
      {organization: req.user!.client.organization, status: 'applying'},
      {projection: {_sid: 1}}
    );
    const applicationsResult = {
      applications: {
        count: pendingApplications.length,
        pending: pendingApplications.map((application) => application._sid)
      }
    };

    //Enrollments stats
    const confirmedEnrollments: Enrollment[] = await enrollmentModel.aggregate([
      {
        $match: {
          organization: req.user!.client.organization,
          status: 'confirmed'
        }
      },
      {
        $lookup: {
          from: 'missions',
          localField: 'mission',
          foreignField: '_id',
          as: 'mission'
        }
      },
      {
        $unwind: '$mission'
      },
      {
        $project: {
          _id: 0,
          _sid: 1,
          startsAt: '$mission.startsAt',
          status: 1
        }
      }
    ]);

    const enrollmentsResult = {
      enrollments: {
        count: confirmedEnrollments.length,
        confirmed: confirmedEnrollments
          .filter((enrollment) => enrollment.status === 'confirmed')
          .map((enrollment) => enrollment._sid)
      }
    };
    // Timesheets stats
    const timesheets: Timesheet[] = await timesheetModel.find(
      {organization: req.user!.client.organization, status: {$in: ['draft', 'submitted']}},
      {projection: {status: 1, _sid: 1, startsAt: 1}}
    );

    const timesheetsWaitingForEntry = confirmedEnrollments
      .filter((enrollment) => enrollment.status === 'confirmed' && enrollment.startsAt < Date.now())
      .map((enrollment) => enrollment._sid);

    const timesheetsResult = {
      timesheets: {
        count: timesheets.length,
        waitingForEntry: timesheetsWaitingForEntry,
        draft: timesheets.filter((timesheet) => timesheet.status === 'draft').map((timesheet) => timesheet._sid),
        submitted: timesheets.filter((timesheet) => timesheet.status === 'submitted').map((timesheet) => timesheet._sid)
      }
    };
    //Expense reports stats
    const expenseReports: ExpenseReport[] = await expenseReportModel.find(
      {organization: req.user!.client.organization, isApproved: false},
      {projection: {status: 1, _sid: 1}}
    );

    const expenseReportsResult = {
      expenseReports: {
        count: expenseReports.length,
        pending: expenseReports
          .filter((expenseReport) => expenseReport.status === 'approvedByWorker')
          .map((expenseReport) => expenseReport._sid)
      }
    };

    const invoices: Invoice[] = await invoiceModel.find(
      {organization: req.user!.client.organization},
      {projection: {status: 1, _sid: 1}}
    );

    const invoicesResult = {
      invoices: {
        count: invoices.length,
        sent: invoices.filter((invoice) => invoice.status === 'submitted').map((invoice) => invoice._sid)
      }
    };

    const results = {
      ...missionsResult,
      ...applicationsResult,
      ...enrollmentsResult,
      ...timesheetsResult,
      ...expenseReportsResult,
      ...invoicesResult
    };

    res.json(results);
  })
);

router.get(
  '/debugIntegrateCarrefourData',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const result = await integrateCarrefourData();
    res.json(result);
  })
);

createResource('Mission', {
  router,
  middleware: compose([requireClientUser, populateUserClient({})]),
  plugins: [...defaultPlugins, missionLocationPlugin, clientOrganizationPlugin, clientMissionPlugin],
  paths: ['/client/missions']
}).build();

// Admin resource

createResource('Mission', {
  router,
  middleware: requireAdminUser,
  plugins: [...defaultPlugins, missionLocationPlugin],
  paths: ['/missions', '/organizations/:organization/missions'],
  params: {
    organization: async (idOrSid: string, model: Model) => {
      const organizationId = ObjectId.isValid(idOrSid)
        ? idOrSid
        : await model.otherModel('Organization').lazyIdFromSid(idOrSid);
      if (!organizationId) {
        throw createError(404);
      }
      return {organization: organizationId};
    }
  }
}).build();
