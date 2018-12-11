// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, lastModifiedPlugin, shortIdPlugin} from '@mgcrea/mongozest';
import defaultPlugins from './plugins/defaultPlugins';
// import {isEmail, isMobilePhone} from 'validator';

import fileUploadBehavior from './behaviors/fileUploadBehavior';

export default class File extends Model {
  static modelName = 'File';
  static schema = {
    fileName: {bsonType: 'string', required: true, minLength: 1},
    originalFileName: {bsonType: 'string'},
    mimeType: {bsonType: 'string', required: true, minLength: 1},
    size: {bsonType: 'long', required: true},
    path: {bsonType: 'string', required: true},
    originalPath: {bsonType: 'string'},
    status: {bsonType: 'string', enum: ['pending', 'active', 'deleted'], required: true},
    // s3-like storage
    uri: {bsonType: 'string', required: true, index: {unique: true}}, // `${level}/${owner}/${key}`
    level: {bsonType: 'string', enum: ['public', 'protected', 'private'], default: 'private'},
    owner: {bsonType: 'objectId'},
    key: {bsonType: 'string', required: true, minLength: 1}
  };
  static plugins = [fileUploadBehavior, ...defaultPlugins];
}

/*
## react-native-image-picker
{
  data: "/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAA"
  fileName: "IMG_0001.JPG"
  fileSize: 6209998
  height: 2848
  isVertical: false
  latitude: 38.0374445
  longitude: -122.80317833333334
  origURL: "assets-library://asset/asset.JPG?id=106E99A1-4F6A-45A2-B320-B0AD4A8E8473&ext=JPG"
  timestamp: "2011-03-13T00:17:25Z"
  uri: "file:///Users/olivier/Library/Developer/CoreSimulator/Devices/2DB82042-BD95-4EB3-A17B-BE43EE71C4F6/data/Containers/Data/Application/838BC54D-6FEB-496D-A695-3A72CECF3174/Documents/images/A6D2583C-B3EC-405D-A193-1E92EE74D24E.jpg"
  width: 4288
}
*/
