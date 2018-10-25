// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, lastModifiedPlugin} from '@mgcrea/mongozest';
import {isEmail, isMobilePhone, isISO31661Alpha3, isURL} from 'validator';

// import hashPasswordPlugin from './plugins/hashPasswordPlugin';
// import signUpBehavior from './behaviors/signUpBehavior';
import workerProfileBehavior from './behaviors/workerProfileBehavior';

const isValidMobilePhone = (value: any) => isMobilePhone(value, ['fr-FR']);

export default class Worker extends Model {
  static modelName = 'Worker';
  static schema = {
    user: {bsonType: 'objectId', required: true, ref: 'User'},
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
    avatar: {
      bsonType: 'object',
      additionalProperties: false,
      properties: {
        fileName: {bsonType: 'string', required: false},
        mimeType: {bsonType: 'string', required: false},
        url: {bsonType: 'string', validate: [isURL, 'invalid url']}
      }
    }
    // experiences
    // - employments
    // - internships
    // education
    // - courses
    // - degrees
    // languages
  };
  static plugins = [lastModifiedPlugin, workerProfileBehavior];
}
