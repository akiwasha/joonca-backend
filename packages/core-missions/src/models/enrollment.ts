import type {Enrollment} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import nanoid from 'nanoid';
import {defaultPlugins, enrollmentLifecycleBehavior, enrollmentStatusPlugin} from './plugins';

const generateBadgeNumber = () => {
  return nanoid().replace(/[_-]/g, '').slice(0, 6).toUpperCase();
};

const schema: Schema<Enrollment> = {
  application: {bsonType: 'objectId', ref: 'Application', required: true},
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  timesheet: {bsonType: 'objectId', ref: 'Timesheet', required: false},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},
  orderForm: {bsonType: 'objectId', ref: 'OrderForm', required: false},
  expenseReport: {bsonType: 'objectId', ref: 'ExpenseReport', required: false},

  blames: {bsonType: 'array', items: {bsonType: 'string'}, required: false, default: []},
  wasFullfilled: {bsonType: 'bool', default: false},
  wasBlacklisted: {bsonType: 'bool', default: false},

  badgeNumber: {bsonType: 'string', required: false, default: generateBadgeNumber},
  // Archive
  isArchivedByWorker: {bsonType: 'bool', default: false}, // hidden in front for worker
  isArchivedByClient: {bsonType: 'bool', default: false}, // hidden in front for client
  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'}
  // providerBadgeNumber: {bsonType: 'string', required: false, default: '${badgeNumber}'}
};

export default class EnrollmentModel extends Model<Enrollment> {
  static modelName = 'Enrollment';
  static schema = schema;
  static plugins = [...defaultPlugins, enrollmentLifecycleBehavior, enrollmentStatusPlugin];
  static indexes = [
    [{mission: 1, worker: 1}, {unique: true}],
    [{provider: 1, providerId: 1}, {unique: true}]
  ];
}
