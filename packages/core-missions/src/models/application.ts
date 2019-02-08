import {Model, lastModifiedPlugin, schemaIndexesPlugin, collectionDefaultsPlugin} from '@mgcrea/mongozest';
import {isURL} from 'validator';
import defaultPlugins from './plugins/defaultPlugins';

export default class Application extends Model {
  static modelName = 'Application';
  static schema = {
    mission: {bsonType: 'objectId', ref: 'Mission', required: true},
    position: {bsonType: 'objectId', ref: 'Position', required: true},
    organization: {bsonType: 'objectId', ref: 'Organization', required: true},
    worker: {bsonType: 'objectId', ref: 'Worker', required: true},
    user: {bsonType: 'objectId', ref: 'User', required: true},
    workerStatus: {bsonType: 'string', enum: ['applying', 'cancelled', 'rejected', 'confirmed'], default: 'applying'},
    workerStatusDate: {bsonType: 'date', default: Date.now},
    clientStatus: {
      bsonType: 'string',
      enum: ['pending', 'reviewing', 'rejected', 'accepted', 'cancelled'],
      default: 'pending'
    },
    clientStatusDate: {bsonType: 'date', default: Date.now},
    isDraft: {bsonType: 'bool', default: false}
  };
  static plugins = [...defaultPlugins];
  static indexes = [[{mission: 1, position: 1, worker: 1}, {unique: true}]];
}

/*
{
		"objectId": "yNnlpLHNoz",
		"mission": {},
		"workerStatus": "applying",
		"worker": {
			"__type": "Pointer",
			"className": "_User",
			"objectId": "oupm4F6OL3"
		},
		"creation": {
			"__type": "Pointer",
			"className": "Event",
			"objectId": "QDRTugQNHY"
		},
		"createdAt": "2018-08-31T13:38:11.554Z",
		"updatedAt": "2018-08-31T13:38:11.554Z"
  }
  */
