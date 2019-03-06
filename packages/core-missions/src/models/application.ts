import {Model} from '@mgcrea/mongozest';
import defaultPlugins from './plugins/defaultPlugins';
import applicationLifecycleBehavior from './plugins/applicationLifecycleBehavior';
import applicationStatusPlugin from './plugins/applicationStatusPlugin';

export default class Application extends Model {
  static modelName = 'Application';
  static schema = {
    mission: {bsonType: 'objectId', ref: 'Mission', required: true},
    position: {bsonType: 'objectId', ref: 'Position', required: true},
    organization: {bsonType: 'objectId', ref: 'Organization', required: true},
    worker: {bsonType: 'objectId', ref: 'Worker', required: true},
    user: {bsonType: 'objectId', ref: 'User', required: true},
    workerHasArchived: {bsonType: 'bool', default: false}, // hidden in front for worker
    clientHasArchived: {bsonType: 'bool', default: false}, // hidden in front for client
    // Source
    provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
    providerId: {bsonType: 'string', required: false, default: '${_sid}'}
  };
  static plugins = [...defaultPlugins, applicationStatusPlugin, applicationLifecycleBehavior];
  static indexes = [
    [{mission: 1, position: 1, worker: 1}, {unique: true}],
    [{provider: 1, providerId: 1}, {unique: true}]
  ];
}
