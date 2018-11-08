// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model} from '@mgcrea/mongozest';
import {isEmail, isMobilePhone, isISO31661Alpha3, isURL} from 'validator';

import defaultPlugins from './plugins/defaultPlugins';
import workerProfileBehavior from './behaviors/workerProfileBehavior';

const isValidMobilePhone = (value: any) => isMobilePhone(value, ['fr-FR']);

export default class Worker extends Model {
  static modelName = 'Worker';
  static schema = {
    user: {bsonType: 'objectId', required: true, ref: 'User'}, // @NOTE or reverse?
    email: {bsonType: 'string', required: true, pattern: '^.+@.+$', validate: [isEmail, 'invalid email']},
    phoneNumber: {
      bsonType: 'string',
      required: true,
      pattern: '^(\\+?33|0)[67]\\d{8}$',
      validate: [isValidMobilePhone, 'invalid phone number']
    },
    firstName: {bsonType: 'string', required: true},
    lastName: {bsonType: 'string', required: true},
    // birthCountry: {bsonType: String, validate: [isISO31661Alpha3, 'invalid country']},
    nationality: {
      bsonType: 'string',
      required: true,
      minLength: 3,
      maxLength: 3,
      validate: [isISO31661Alpha3, 'invalid nationality']
    },
    gender: {bsonType: 'string', enum: ['male', 'female']},
    // @TODO make schema
    avatar: {bsonType: 'string', validate: [isURL, 'invalid url']}
    // avatar: {
    //   bsonType: 'object',
    //   additionalProperties: false,
    //   properties: {
    //     fileName: {bsonType: 'string', required: false},
    //     mimeType: {bsonType: 'string', required: false},
    //     url: {bsonType: 'string', validate: [isURL, 'invalid url']}
    //   }
    // }
    // experiences
    // - employments
    // - internships
    // education
    // - courses
    // - degrees
    // languages
  };
  static plugins = [...defaultPlugins, workerProfileBehavior];
}

/*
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
*/
