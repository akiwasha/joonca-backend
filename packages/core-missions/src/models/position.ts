import {Model, lastModifiedPlugin, schemaIndexesPlugin, collectionDefaultsPlugin} from '@mgcrea/mongozest';
import {isURL} from 'validator';
import defaultPlugins from './plugins/defaultPlugins';

export default class Position extends Model {
  static modelName = 'Position';
  static schema = {
    name: {bsonType: 'string', required: true, index: {unique: true}},
    description: {bsonType: 'string', required: false},
    category: {bsonType: 'string', required: true},
    designation: {bsonType: 'string', required: true},
    isDraft: {bsonType: 'bool', default: false},
    picture: {bsonType: 'string', file: true}
  };
  static plugins = [...defaultPlugins];
}
