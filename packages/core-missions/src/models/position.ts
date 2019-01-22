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
    skills: {bsonType: 'array', required: true, items: {bsonType: 'string'}},
    isDraft: {bsonType: 'bool', default: false},
    picture: {bsonType: 'string', file: true}
  };
  static plugins = [...defaultPlugins];
}

/*
{
  "objectId": "qz6Lots0m2",
  "updatedAt": "2018-05-22T14:41:46.971Z",
  "shortName_fr": "Responsable d'affaires en industrie",
  "name_fr": "Responsable d'affaires en industrie",
  "ogr": 18608,
  "createdAt": "2016-02-12T20:21:13.049Z",
  "job": {
    "__type": "Pointer",
    "className": "Job",
    "objectId": "3sToDT90Sx"
  },
  "feature": {
    "__type": "Pointer",
    "className": "Feature",
    "objectId": "1iG95Dc1JB"
  },
  "tags": ["responsable-d-affaires-en-industrie"],
  "name_fr_m": "Responsable d'affaires en industrie",
  "name_fr_f": "Responsable d'affaires en industrie",
  "__type": "Object",
  "className": "Position"
}
*/
