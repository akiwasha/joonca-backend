// import log, {chalkString} from '@joonca/utils-logger';
// import {ObjectId} from 'mongodb';
import assert from 'assert';
import {Decimal128} from 'mongodb';

import {WORKER_POSITIONS_PROJECTION} from 'src/routers/missions';

// import createError from 'http-errors';

export const WORKER_APPLICATIONS_PROJECTION = {
  _sid: 1,
  mission: 1,
  workerStatus: 1,
  workerStatusDate: 1,
  clientStatus: 1,
  clientStatusDate: 1,
  createdAt: 1
};
export const WORKER_ORGANIZATIONS_PROJECTION = {
  _sid: 1,
  name: 1
};
export default function applicationbAggregationBehavior(query: {[s: string]: any} = {}, model: Model) {
  const Application = model;

  model.addStatics({
    // @NOTE A worker is posting a new application for a mission
    aggregateForWorker: async (user: {[s: string]: any}) => {
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker;
      const applications = await Application.aggregate([
        {
          $match: {...query, worker: workerId}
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
            ...WORKER_APPLICATIONS_PROJECTION,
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
      applications.forEach(application => {
        const {salary} = application.mission;
        if (salary instanceof Decimal128) {
          application.mission.salary = parseInt(salary.toString(), 10);
        }
      });
      return applications;
    }
  });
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
