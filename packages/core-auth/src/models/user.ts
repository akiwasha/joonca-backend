// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model} from '@mongozest/core';
import {caseTransformPlugin} from '@mongozest/plugins';
import {isEmail, isMobilePhone} from 'validator';

import defaultPlugins from './plugins/defaultPlugins';
import userLifecyclePlugin from './plugins/userLifecycleBehavior';
import hashPasswordPlugin from './plugins/hashPasswordPlugin';
import workerSignUpBehavior from './behaviors/workerSignUpBehavior';
import clientSignUpBehavior from './behaviors/clientSignUpBehavior';
import userLogInBehavior from './behaviors/userLogInBehavior';
import userOrganizationBehavior from './behaviors/userOrganizationBehavior';

export const isTestMobilePhone = (value: any) => /^(\+?33|0)93462\d{4}$/.test(value);

const isValidMobilePhone = (value: any) => isTestMobilePhone(value) || isMobilePhone(value, 'fr-FR'); // @TODO typescript ['fr-FR']

const {JOONCA_ROOT_PASSWORD = 'pocus'} = process.env;

export default class User extends Model {
  static modelName = 'User';
  static schema = {
    username: {bsonType: 'string', required: true, minLength: 1, index: {unique: true}},
    avatar: {bsonType: 'string', file: true},
    firstName: {bsonType: 'string', required: false, caseTransform: ['lowerCase', 'startCase']},
    lastName: {bsonType: 'string', required: false, caseTransform: ['lowerCase', 'startCase']},
    // password: {bsonType: 'string', pattern, minLength: 60, maxLength: 60, select: false},
    passwordExpiresAt: {bsonType: 'date'},
    isBlocked: {bsonType: 'bool', default: false},
    isVerified: {bsonType: 'bool', default: false},
    verificationCode: {bsonType: 'string', pattern: '^\\d{4}$', select: false},
    verificationCodeDate: {bsonType: 'date'},
    verificationAttempts: {bsonType: 'int', default: 0},
    verificationAttemptDate: {bsonType: 'date'},
    verifiedAt: {bsonType: 'date'},
    email: {
      bsonType: 'string',
      required: false,
      pattern: '^.+@.+$',
      validate: [isEmail, 'invalid email']
    },
    phoneNumber: {
      bsonType: 'string',
      required: false,
      pattern: '^(\\+?33|0)[1234567]\\d{8}|(\\+?33|0)93462\\d{4}$', // 093462 is the testing prefix
      validate: [isValidMobilePhone, 'invalid phone number']
    },
    role: {bsonType: 'string', required: true, enum: ['admin', 'worker', 'client']},
    groups: {
      bsonType: 'array',
      items: {bsonType: 'objectId'}
    },
    devices: {
      bsonType: 'array',
      items: {bsonType: 'objectId', ref: 'Device'}
    },
    worker: {
      bsonType: 'objectId',
      ref: 'Worker'
    }
  };
  static plugins = [
    hashPasswordPlugin,
    caseTransformPlugin,
    workerSignUpBehavior,
    clientSignUpBehavior,
    userLogInBehavior,
    userLifecyclePlugin,
    userOrganizationBehavior,
    ...defaultPlugins
  ];
  static defaults = [
    {
      username: 'olivier@mgcrea.io',
      email: 'olivier@mgcrea.io',
      firstName: 'Olivier',
      lastName: 'Louvignes',
      password: JOONCA_ROOT_PASSWORD,
      role: 'admin',
      isVerified: true
    }
  ];
  // async initialize() {
  //   await super.initialize();
  //   const {collection} = this;
  //   // @docs http://mongodb.github.io/node-mongodb-native/3.1/api/Collection.html#ensureIndex
  //   const indexName = await collection.ensureIndex('username', {name: 'username', unique: true});
  // }
}

/*
db.createCollection( "people" , {
   validator: { $jsonSchema: {
      bsonType: "object",
      required: [ "name", "surname", "email" ],
      properties: {
         name: {
            bsonType: "string",
            description: "required and must be a string" },
         surname: {
            bsonType: "string",
            description: "required and must be a string" },
         email: {
            bsonType: "string",
            pattern: "^.+\@.+$",
            description: "required and must be a valid email address" },
         year_of_birth: {
            bsonType: "int",
            minimum: 1900,
            maximum: 2018,
            description: "the value must be in the range 1900-2018" },
         gender: {
            enum: [ "M", "F" ],
            description: "can be only M or F" }
      }
   }
}})
*/

/*
# Cognito
{"ClientId":"479g8tjskoqb8jjosn1ucbi8c1","Username":"+33605226225","Password":"Foobarbaz8","UserAttributes":[{"Name":"phone_number","Value":"+33605226225"},{"Name":"email","Value":"olouvignes@gmail.com"}],"ValidationData":null}
*/

/*
# qonto
avatar: {,…}
avatar_thumb: {,…}
birth_city: "Le Chesnay"
birth_country: "FR"
birth_zipcode: "78150"
birthdate: "1986-02-22"
default_avatar: {,…}
default_avatar_thumb: {,…}
email: "olivier@mgcrea.io"
first_name: "Olivier"
full_name: "Olivier Louvignes"
gender: "male"
id: "71c15f55-d64b-47b7-9ab3-c63e6d251775"
last_name: "Louvignes"
locale: "fr"
mfa_enabled: true
mfa_method: "by_sms"
onboarded: true
otp_enabled: true
otp_method: "by_sms"
pending_email: null
pending_phone_number: null
phone_number: "+33605226225"
phone_number_verified: true
security_pin_set: false
timezone: "Europe/Paris"
*/
