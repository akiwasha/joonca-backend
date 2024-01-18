import {Model, Schema} from '@mongozest/core';
import {defaultPlugins} from './plugins';
import type {Position} from '@joonca/typings';

const schema: Schema<Position> = {
  name: {bsonType: 'string', required: true, index: {unique: true}},
  description: {bsonType: 'string', required: false},
  category: {bsonType: 'string', required: true},
  profession: {bsonType: 'string', required: true},
  designation: {bsonType: 'string', required: true, index: {unique: true}},
  skills: {bsonType: 'array', required: false, items: {bsonType: 'string'}, default: []},
  isCustomPosition: {bsonType: 'bool', required: false, default: false},
  isDraft: {bsonType: 'bool', default: false},
  picture: {bsonType: 'string', file: true}
};

export default class PositionModel extends Model {
  static modelName = 'Position';
  static schema = schema;
  static plugins = [...defaultPlugins];
}
