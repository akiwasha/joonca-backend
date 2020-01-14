// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, ObjectId} from '@mongozest/core';
import {lastModifiedPlugin, shortIdPlugin} from '@mongozest/plugins';
import defaultPlugins from './plugins/defaultPlugins';
// import {isEmail, isMobilePhone} from 'validator';

import fileUploadBehavior from './behaviors/fileUploadBehavior';
import fileLifecycleBehavior from './behaviors/fileLifecycleBehavior';

interface FileSchema {
  fileName: string;
  originalFileName?: string;
  mimeType: string;
  size: number;
  path: string;
  originalPath: string;
  status: 'pending' | 'active' | 'deleted';
  // s3-like storage
  uri: string; // `${level}/${owner}/${key}`
  level: 'public' | 'protected' | 'private';
  owner: ObjectId;
  key: string;
}

export default class File extends Model<FileSchema> {
  static modelName = 'File';
  static schema = {
    fileName: {bsonType: 'string', required: true},
    originalFileName: {bsonType: 'string'},
    mimeType: {bsonType: 'string', required: true},
    size: {bsonType: 'long', required: true},
    path: {bsonType: 'string', required: true},
    originalPath: {bsonType: 'string'},
    originalKey: {bsonType: 'string'},
    createdBy: {bsonType: 'objectId', ref: 'User', required: true},
    status: {bsonType: 'string', enum: ['pending', 'active', 'deleted'], required: true, default: 'pending'},
    // s3-like storage
    uri: {bsonType: 'string', required: true, index: {unique: true}}, // `${level}/${owner}/${key}`
    level: {bsonType: 'string', enum: ['public', 'protected', 'private'], required: true, default: 'private'},
    owner: {bsonType: 'objectId', ref: 'User', required: true},
    key: {bsonType: 'string', required: true}
  };
  static plugins = [fileUploadBehavior, fileLifecycleBehavior, ...defaultPlugins];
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

/*
  {
    "_id": "5c5491b7db7057425f4d3ca8",
    "fileName": "avatar.jpg",
    "originalFileName": "Picture.jpg",
    "mimeType": "image/jpeg",
    "size": 48023,
    "path": "/files/protected/5c549186a827ac9c25bd2506/users/H94eSSOU2/avatar.jpg",
    "originalPath": "/app/packages/storage-server/data/uploads/87ad57dc067c29630ccfef4c2ac10cd5",
    "uri": "protected/5c549186a827ac9c25bd2506/users/H94eSSOU2/avatar.jpg",
    "status": "active",
    "level": "protected",
    "owner": "5c549186a827ac9c25bd2506",
    "key": "users/H94eSSOU2/avatar.jpg",
    "createdAt": "2019-02-01T18:36:39.456Z",
    "updatedAt": "2019-02-01T18:36:41.398Z",
    "_sid": "kpNNkvft_"
  }
*/
