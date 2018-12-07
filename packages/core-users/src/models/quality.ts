import {Model, lastModifiedPlugin, schemaIndexesPlugin, collectionDefaultsPlugin} from '@mgcrea/mongozest';
import defaultPlugins from './plugins/defaultPlugins';

export default class Quality extends Model {
  static modelName = 'Quality';
  static schema = {
    name: {bsonType: 'string', trim: true, required: true, index: {unique: true}}
  };
  static plugins = [...defaultPlugins];
}
