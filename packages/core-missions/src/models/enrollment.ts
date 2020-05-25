import {Model, ObjectId, SchemaProperties, Schema} from '@mongozest/core';
import defaultPlugins from './plugins/defaultPlugins';
import enrollmentLifecycleBehavior from './plugins/enrollmentLifecycleBehavior';
import enrollmentStatusPlugin, {EnrollmentSchemaStatusProps} from './plugins/enrollmentStatusPlugin';
import {CreatedByPluginProps} from '@mgcrea/mongozest/src/plugins/createdByPlugin';
import shortid from 'shortid';

export interface EnrollmentSchema extends EnrollmentSchemaStatusProps, CreatedByPluginProps {
  _id?: ObjectId;
  application: ObjectId;
  mission: ObjectId;
  position: ObjectId;
  organization: ObjectId;
  worker: ObjectId;
  user: ObjectId;
  timesheet: ObjectId;
  blames: {
    wasLateCancelled: boolean;
    wasLateAborted: boolean;
  };
  badgeNumber: string;
  isArchivedByWorker: boolean;
  isArchivedByClient: boolean;
  provider: 'joonca' | 'ivalis';
  providerId: string;
  providerBadgeNumber: string;
}

const schema: Schema<EnrollmentSchema> = {
  application: {bsonType: 'objectId', ref: 'Application', required: true},
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  timesheet: {bsonType: 'objectId', ref: 'Timesheet', required: false},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},
  blames: {
    bsonType: 'object',
    additionalProperties: false,
    properties: {
      wasLateCancelled: {bsonType: 'bool', default: false},
      wasLateAborted: {bsonType: 'bool', default: false}
    }
  },
  badgeNumber: {bsonType: 'string', required: false, default: shortid.generate},
  // Archive
  isArchivedByWorker: {bsonType: 'bool', default: false}, // hidden in front for worker
  isArchivedByClient: {bsonType: 'bool', default: false}, // hidden in front for client
  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'},
  providerBadgeNumber: {bsonType: 'string', required: false, default: '${badgeNumber}'}
};

export default class Application extends Model<EnrollmentSchema> {
  static modelName = 'Enrollment';
  static schema = schema;
  static plugins = [...defaultPlugins, enrollmentLifecycleBehavior, enrollmentStatusPlugin];
  static indexes = [
    [{mission: 1, worker: 1}, {unique: true}],
    [{provider: 1, providerId: 1}, {unique: true}]
  ];
}
