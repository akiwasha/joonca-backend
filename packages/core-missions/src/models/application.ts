import {Model, ObjectId, SchemaProperties} from '@mongozest/core';
import defaultPlugins from './plugins/defaultPlugins';
import applicationLifecycleBehavior from './plugins/applicationLifecycleBehavior';
import applicationStatusPlugin, {ApplicationSchemaStatusProps} from './plugins/applicationStatusPlugin';
import {CreatedByPluginProps} from '@mgcrea/mongozest/src/plugins/createdByPlugin';

export interface ApplicationSchema extends ApplicationSchemaStatusProps, CreatedByPluginProps {
  _id?: ObjectId;
  mission: ObjectId;
  position: ObjectId;
  organization: ObjectId;
  worker: ObjectId;
  user: ObjectId;
  enrollment?: ObjectId;
  isArchivedByWorker: boolean;
  isArchivedByClient: boolean;
  provider: 'joonca' | 'ivalis';
  providerId: string;
}

const schema: SchemaProperties<ApplicationSchema> = {
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  enrollment: {bsonType: 'objectId', ref: 'Enrollment', required: false},
  isArchivedByWorker: {bsonType: 'bool', default: false}, // hidden in front for worker
  isArchivedByClient: {bsonType: 'bool', default: false}, // hidden in front for client
  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'}
};

export default class Application extends Model<ApplicationSchema> {
  static modelName = 'Application';
  static schema = schema;
  static plugins = [...defaultPlugins, applicationStatusPlugin, applicationLifecycleBehavior];
  static indexes = [
    [{mission: 1, position: 1, worker: 1}, {unique: true}],
    [{provider: 1, providerId: 1}, {unique: true}]
  ];
}

// export default createModel<Application>('Application', {schema, plugins, indexes});
