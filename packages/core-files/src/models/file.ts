// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, lastModifiedPlugin, shortIdPlugin} from '@mgcrea/mongodb-leaf';
// import {isEmail, isMobilePhone} from 'validator';

import fileUploadBehavior from './behaviors/fileUploadBehavior';

export default class File extends Model {
  static schema = {
    fileName: {type: 'string', required: true, index: {unique: true}},
    mimeType: {type: 'string', required: true},
    size: {type: 'long', required: true},
    uri: {type: 'string', required: false}
  };
  static jsonSchema = {
    bsonType: 'object',
    additionalProperties: false,
    required: ['fileName', 'originalFileName', 'mimeType', 'size', 'path', 'originalPath'],
    properties: {
      _id: {
        bsonType: 'objectId'
      },
      fileName: {
        bsonType: 'string',
        minLength: 1
      },
      originalFileName: {
        bsonType: 'string',
        minLength: 1
      },
      mimeType: {
        bsonType: 'string'
      },
      size: {
        bsonType: 'long'
      },
      level: {
        bsonType: 'string',
        enum: ['public', 'protected', 'private']
      },
      path: {
        bsonType: 'string'
      },
      originalPath: {
        bsonType: 'string'
      },
      uri: {
        // @virtual `${level}/${owner}/${key}` ?
        bsonType: 'string'
      },
      link: {
        // @virtual
        bsonType: 'string'
      },
      owner: {
        bsonType: 'objectId'
      }
    }
  };
  static plugins = [lastModifiedPlugin, shortIdPlugin, fileUploadBehavior];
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
