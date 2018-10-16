import {Model, lastModifiedPlugin} from '@mgcrea/mongodb-interface';
import {ObjectId} from 'mongodb';

export default class Group extends Model {
  static schema = {
    name: {type: 'string', trim: true, required: true, index: {unique: true}}
  };
  static jsonSchema = {
    bsonType: 'object',
    additionalProperties: false,
    required: ['name'],
    properties: {
      _id: {
        bsonType: 'objectId'
      },
      name: {
        bsonType: 'string'
      }
    }
  };
  static plugins = [lastModifiedPlugin];
  static defaults = [{name: 'workers'}, {name: 'clients'}, {name: 'admins'}];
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
Cognito
{"ClientId":"479g8tjskoqb8jjosn1ucbi8c1","Username":"+33605226225","Password":"Foobarbaz8","UserAttributes":[{"Name":"phone_number","Value":"+33605226225"},{"Name":"email","Value":"olouvignes@gmail.com"}],"ValidationData":null}
*/
