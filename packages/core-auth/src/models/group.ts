import {Group} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {defaultPlugins} from './plugins';

export default class GroupModel extends Model<Group> {
  static modelName = 'Group';
  static schema: Schema<Group> = {
    name: {bsonType: 'string', trim: true, required: true, index: {unique: true}}
  };
  static plugins = [...defaultPlugins];
  static defaults = [{name: 'workers'}, {name: 'clients'}, {name: 'admins'}];
}
