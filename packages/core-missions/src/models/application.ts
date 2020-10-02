import {Model, SchemaProperties} from '@mongozest/core';
import type {Application} from '@joonca/typings';
import applicationLifecycleBehavior from './plugins/applicationLifecycleBehavior';
import applicationStatusPlugin from './plugins/applicationStatusPlugin';
import defaultPlugins from './plugins/defaultPlugins';

const schema: SchemaProperties<Application> = {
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

export default class ApplicationModel extends Model<Application> {
  static modelName = 'Application';
  static schema = schema;
  static plugins = [...defaultPlugins, applicationStatusPlugin, applicationLifecycleBehavior];
  static indexes = [
    [{mission: 1, position: 1, worker: 1}, {unique: true}],
    [{provider: 1, providerId: 1}, {unique: true}]
  ];
}

// export default createModel<Application>('Application', {schema, plugins, indexes});
