// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, lastModifiedPlugin} from '@mgcrea/mongodb-interface';
import {isEmail, isMobilePhone, isISO31661Alpha3, isURL} from 'validator';

// import hashPasswordPlugin from './plugins/hashPasswordPlugin';
// import signUpBehavior from './behaviors/signUpBehavior';
import workerProfileBehavior from './behaviors/workerProfileBehavior';

const isValidMobilePhone = (value: any) => isMobilePhone(value, ['fr-FR']);

export default class Worker extends Model {
  static schema = {
    user: {type: 'objectId', ref: 'User'},
    email: {type: 'string', trim: true, required: true, validate: [isEmail, 'invalid email']},
    phoneNumber: {type: 'string', trim: true, required: true, validate: [isValidMobilePhone, 'invalid phone number']},
    firstName: {type: 'string', trim: true, required: true},
    lastName: {type: 'string', trim: true, required: true},
    // birthCountry: {type: String, trim: true, validate: [isISO31661Alpha3, 'invalid country']},
    nationality: {type: 'string', trim: true, required: true, validate: [isISO31661Alpha3, 'invalid nationality']},
    gender: {type: 'string', enum: ['male', 'female']},
    // @TODO make schema
    avatar: {
      fileName: {type: 'string', trim: true, required: false},
      mimeType: {type: 'string', trim: true, required: false},
      url: {type: 'string', validate: [isURL, 'invalid url']}
    }
    // experiences
    // - employments
    // - internships
    // education
    // - courses
    // - degrees
    // languages
  };
  static jsonSchema = {
    bsonType: 'object',
    additionalProperties: false,
    required: ['user', 'email', 'phoneNumber', 'firstName', 'lastName', 'nationality', 'gender'],
    properties: {
      _id: {
        bsonType: 'objectId'
      },
      user: {
        bsonType: 'objectId'
      },
      email: {
        bsonType: 'string',
        pattern: '^.+@.+$'
      },
      phoneNumber: {
        bsonType: 'string',
        pattern: '^(\\+?33|0)[67]\\d{8}$'
      },
      firstName: {
        bsonType: 'string'
      },
      lastName: {
        bsonType: 'string'
      },
      nationality: {
        bsonType: 'string',
        minLength: 3,
        maxLength: 3
      },
      gender: {
        enum: ['male', 'female']
      },
      avatar: {
        bsonType: 'object',
        additionalProperties: false,
        properties: {
          fileName: {bsonType: 'string'},
          mimeType: {bsonType: 'string'},
          url: {bsonType: 'string'}
        }
      }
    }
  };
  static plugins = [lastModifiedPlugin, workerProfileBehavior];
}
