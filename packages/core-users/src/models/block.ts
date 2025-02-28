import type {Block} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {defaultPlugins} from './plugins';
import {blockLifecycleBehavior} from './plugins/blockLifecycleBehavior';

const schema: Schema<Block> = {
  user: {bsonType: 'objectId', required: false, ref: 'User', index: {unique: true}},
  organization: {bsonType: 'objectId', required: false, ref: 'Organization'},
  scope: {bsonType: 'string', enum: ['ORGANIZATION', 'USER'], required: true},
  type: {bsonType: 'string', enum: ['TOTAL', 'PARTIAL'], required: true},
  reason: {bsonType: 'string', required: false},
  expiresAt: {bsonType: 'date', required: false},
  blockedFeatures: {
    bsonType: 'array',
    items: {bsonType: 'string', enum: ['CREATE_MISSIONS', 'CREATE_MANUAL_INVOICES']},
    required: false
  }
};

const plugins = [blockLifecycleBehavior, ...defaultPlugins];

export default class BlockModel extends Model<Block> {
  static modelName = 'Block';
  static schema = schema;
  static plugins = plugins;
}
