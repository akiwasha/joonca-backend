import {Application, User, Worker} from '@joonca/typings';
import {Model, Populated} from '@mongozest/core';
import assert from 'assert';
import {query} from 'express';
import {Decimal128} from 'mongodb';
import {WORKER_POSITIONS_PROJECTION} from 'src/config/api';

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

export const applicationbAggregationBehavior = (model: Model<Application>): void => {
  model.addStatics({
    // @NOTE A worker is posting a new application for a mission
    aggregateForWorker: async (user: User) => {
      assert(user.worker, 'Missing required `user.worker`');
      const {_id: workerId} = user.worker as Populated<Worker>;
      const applications = await model.aggregate<Populated<Application>>([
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
            mission: {$mergeObjects: ['$mission', {position: '$position'}, {organization: '$organization'}]},
            position: WORKER_POSITIONS_PROJECTION,
            organization: WORKER_ORGANIZATIONS_PROJECTION
          }
        }
      ]);
      applications.forEach((application) => {
        const {salary} = application.mission;
        if ((salary as unknown) instanceof Decimal128) {
          // @NOTE still required?
          application.mission.salary = parseInt(salary.toString(), 10);
        }
      });
      return applications;
    }
  });
};
