import {ApiKey} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {defaultPlugins} from './plugins';
import {apiKeyLifecycleBehavior} from './behaviors';

const schema: Schema<ApiKey> = {
  key: {bsonType: 'string', required: true, minLength: 1, index: {unique: true}},
  user: {bsonType: 'objectId', required: true, ref: 'User', index: {unique: true}}
};

const plugins = [apiKeyLifecycleBehavior, ...defaultPlugins];

export default class ApiKeyModel extends Model<ApiKey> {
  static modelName = 'ApiKey';
  static schema = schema;
  static plugins = plugins;
}
