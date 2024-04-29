import type {Invitation} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {defaultPlugins, invitationLifecycleBehavior, invitationStatusPlugin} from './plugins';

// const userSchema = {
//   bsonType: 'object',
//   additionalProperties: false,
//   properties: {
//     _id: {bsonType: 'objectId', ref: 'User', required: true},
//     _sid: {bsonType: 'string', required: true},
//     firstName: {bsonType: 'string', required: true},
//     lastName: {bsonType: 'string', required: true},
//     phoneNumber: {bsonType: 'string', required: true},
//     isBlocked: {bsonType: 'bool', required: true},
//     avatar: {bsonType: 'string', required: true}
//   }
// };
// const workerSchema = {
//   bsonType: 'object',
//   additionalProperties: false,
//   properties: {
//     _id: {bsonType: 'objectId', ref: 'Worker', required: true},
//     _sid: {bsonType: 'string', required: true},
//     gender: {bsonType: 'string', required: true},
//     nationality: {bsonType: 'string', required: true}
//   }
// };

const schema: Schema<Invitation> = {
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  user: {bsonType: 'objectId', ref: 'User', required: false},
  worker: {bsonType: 'objectId', ref: 'Worker', required: false},
  email: {bsonType: 'string', required: false},
  invitationCount: {bsonType: 'int', required: false, default: 1}
};

export default class InvitationModel extends Model<Invitation> {
  static modelName = 'Invitation';
  static schema = schema;
  static plugins = [...defaultPlugins, invitationStatusPlugin, invitationLifecycleBehavior];
}
