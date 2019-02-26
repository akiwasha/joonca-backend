import {Model} from '@mgcrea/mongozest';
import defaultPlugins from './plugins/defaultPlugins';
import applicationLifecycleBehavior from './plugins/applicationLifecycleBehavior';

const APPLICATION_WORKER_STATUS_ENUM = [
  'applying', // candidature
  'withdrawn', // annulation avant confirmation de présence
  'confirmed', // confirmation de présence
  'aborted', // annulation après confirmation de présence
  'deserted', // annulation moins de 24h avant l'évènement
  'vanished' // non présentation le jour J
];
const APPLICATION_CLIENT_STATUS_ENUM = [
  'pending', // en attente
  'reviewing', // pris connaissance
  'rejected', // rejet
  'accepted', // acceptation
  'cancelled', // annulation manuelle
  'terminated', // annulation automatique
  'scheduled' // confirmation/programmation
];
const APPLICATION_STATUS_ENUM = [...APPLICATION_WORKER_STATUS_ENUM, ...APPLICATION_CLIENT_STATUS_ENUM];

const applicationStatusSchema = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: APPLICATION_STATUS_ENUM},
    role: {bsonType: 'string', enum: ['worker', 'client']},
    date: {bsonType: 'date', default: Date.now},
    user: {bsonType: 'objectId', ref: 'User'}
  }
};

export default class Application extends Model {
  static modelName = 'Application';
  static schema = {
    mission: {bsonType: 'objectId', ref: 'Mission', required: true},
    position: {bsonType: 'objectId', ref: 'Position', required: true},
    organization: {bsonType: 'objectId', ref: 'Organization', required: true},
    worker: {bsonType: 'objectId', ref: 'Worker', required: true},
    user: {bsonType: 'objectId', ref: 'User', required: true},
    statusHistory: {bsonType: 'array', required: true, items: applicationStatusSchema},
    workerStatus: {bsonType: 'string', enum: APPLICATION_WORKER_STATUS_ENUM, default: 'applying'},
    workerStatusDate: {bsonType: 'date', default: Date.now},
    workerHasArchived: {bsonType: 'bool', default: false}, // hidden in front for client
    clientStatus: {
      bsonType: 'string',
      enum: APPLICATION_CLIENT_STATUS_ENUM,
      default: 'pending'
    },
    clientStatusDate: {bsonType: 'date', default: Date.now},
    clientHasArchived: {bsonType: 'bool', default: false}, // hidden in front for client
    isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
  };
  static plugins = [...defaultPlugins, applicationLifecycleBehavior];
  static indexes = [[{mission: 1, position: 1, worker: 1}, {unique: true}]];
}
