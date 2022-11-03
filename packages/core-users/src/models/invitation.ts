import type {Invitation} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {defaultPlugins, invitationLifecycleBehavior, invitationStatusPlugin} from './plugins';

const schema: Schema<Invitation> = {
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  user: {bsonType: 'objectId', ref: 'User', required: false},
  worker: {bsonType: 'objectId', ref: 'Worker', required: false},
  email: {bsonType: 'string', required: false}
};

export default class InvitationModel extends Model<Invitation> {
  static modelName = 'Invitation';
  static schema = schema;
  static plugins = [...defaultPlugins, invitationStatusPlugin, invitationLifecycleBehavior];
}
