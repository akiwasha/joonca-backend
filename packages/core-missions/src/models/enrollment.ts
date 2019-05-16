import {Model, ObjectId, SchemaProperties} from '@mgcrea/mongozest';
import defaultPlugins from './plugins/defaultPlugins';
import enrollmentLifecycleBehavior from './plugins/enrollmentLifecycleBehavior';
// import applicationStatusPlugin from './plugins/applicationStatusPlugin';

export interface EnrollmentSchema {
  _id?: ObjectId;
  application: ObjectId;
  mission: ObjectId;
  position: ObjectId;
  organization: ObjectId;
  worker: ObjectId;
  user: ObjectId;
  isArchivedByWorker: boolean;
  isArchivedByClient: boolean;
  provider: 'joonca' | 'ivalis';
  providerId: string;
}

export default class Application extends Model<EnrollmentSchema> {
  static modelName = 'Enrollment';
  static schema: SchemaProperties<EnrollmentSchema> = {
    application: {bsonType: 'objectId', ref: 'Application', required: true},
    mission: {bsonType: 'objectId', ref: 'Mission', required: true},
    position: {bsonType: 'objectId', ref: 'Position', required: true},
    organization: {bsonType: 'objectId', ref: 'Organization', required: true},
    worker: {bsonType: 'objectId', ref: 'Worker', required: true},
    user: {bsonType: 'objectId', ref: 'User', required: true},
    isArchivedByWorker: {bsonType: 'bool', default: false}, // hidden in front for worker
    isArchivedByClient: {bsonType: 'bool', default: false}, // hidden in front for client
    // Source
    provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
    providerId: {bsonType: 'string', required: false, default: '${_sid}'}
  };
  static plugins = [...defaultPlugins, enrollmentLifecycleBehavior];
  static indexes = [[{mission: 1, worker: 1}, {unique: true}], [{provider: 1, providerId: 1}, {unique: true}]];
}
