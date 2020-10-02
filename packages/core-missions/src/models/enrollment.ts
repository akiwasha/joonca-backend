import {Model, Schema} from '@mongozest/core';
import shortid from 'shortid';
import type {Enrollment} from '@joonca/typings';
import defaultPlugins from './plugins/defaultPlugins';
import {enrollmentStatusPlugin, enrollmentLifecycleBehavior} from './plugins';

const schema: Schema<Enrollment> = {
  application: {bsonType: 'objectId', ref: 'Application', required: true},
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  timesheet: {bsonType: 'objectId', ref: 'Timesheet', required: false},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},

  blames: {bsonType: 'array', items: {type: 'string'}, required: false, default: []},
  wasFullfilled: {bsonType: 'bool', default: false},
  wasBlacklisted: {bsonType: 'bool', default: false},

  badgeNumber: {bsonType: 'string', required: false, default: shortid.generate},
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
