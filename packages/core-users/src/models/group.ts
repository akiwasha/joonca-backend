import {Model, lastModifiedPlugin, schemaIndexesPlugin, collectionDefaultsPlugin} from '@mgcrea/mongozest';
import {ObjectId} from 'mongodb';

export default class Group extends Model {
  static modelName = 'Group';
  static schema = {
    name: {bsonType: 'string', trim: true, required: true, index: {unique: true}}
  };
  static plugins = [schemaIndexesPlugin, lastModifiedPlugin, collectionDefaultsPlugin];
  static defaults = [{name: 'workers'}, {name: 'clients'}, {name: 'admins'}];
}
