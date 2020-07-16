import {Model} from '@mongozest/core';
import defaultPlugins from './plugins/defaultPlugins';
import {BaseSchema} from '@mongozest/core/lib/schema';

export default class Group extends Model {
  static modelName = 'Group';
  static schema = {
    name: {bsonType: 'string', trim: true, required: true, index: {unique: true}}
  };
  static plugins = [...defaultPlugins];
  static defaults = [{name: 'workers'}, {name: 'clients'}, {name: 'admins'}];
}
