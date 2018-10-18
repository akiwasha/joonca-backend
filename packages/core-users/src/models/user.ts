// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, lastModifiedPlugin, shortIdPlugin} from '@mgcrea/mongodb-interface';
import {isEmail, isMobilePhone} from 'validator';

import hashPasswordPlugin from './plugins/hashPasswordPlugin';
import userSignUpBehavior from './behaviors/userSignUpBehavior';

const isValidMobilePhone = (value: any) => isMobilePhone(value, ['fr-FR']);

export default class User extends Model {
  static schema = {
    username: {type: String, trim: true, required: true, index: {unique: true}},
    password: {type: String, trim: true, required: false, select: false},
    validationCode: {type: Number, trim: true, required: false, select: false},
    isValidated: {type: Boolean, required: false, default: false},
    validatedAt: {type: Date, required: false, default: Date.now},
    email: {type: String, validate: [isEmail, 'invalid email']},
    phoneNumber: {type: String, validate: [isValidMobilePhone, 'invalid phoneNumber']}
  };
  static jsonSchema = {
    bsonType: 'object',
    additionalProperties: false,
    required: ['username', 'role'],
    properties: {
      _id: {
        bsonType: 'objectId'
      },
      username: {
        bsonType: 'string'
      },
      password: {
        bsonType: 'string'
      },
      validationCode: {
        bsonType: 'int',
        minimum: 1000,
        maximum: 9999
      },
      isValidated: {
        bsonType: 'bool'
      },
      validatedAt: {
        bsonType: 'date'
      },
      email: {
        bsonType: 'string',
        pattern: '^.+@.+$'
      },
      phoneNumber: {
        bsonType: 'string',
        pattern: '^(\\+?33|0)[67]\\d{8}$'
      },
      role: {
        enum: ['admin', 'worker', 'client']
      },
      groups: {
        bsonType: 'array',
        items: {bsonType: 'objectId'}
      }
    }
  };
  static plugins = [lastModifiedPlugin, shortIdPlugin, hashPasswordPlugin, userSignUpBehavior];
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
