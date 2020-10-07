import type {Client} from '@joonca/typings';
import {JsonSchema, Model} from '@mongozest/core';
import validator from 'validator';
import {clientProfileBehavior, defaultPlugins} from './plugins';
import {placeSchema} from './schemas';

const {isISO31661Alpha2} = validator;

const schema: JsonSchema<Client> = {
  user: {bsonType: 'objectId', required: true, ref: 'User', index: {unique: true}},
  organization: {bsonType: 'objectId', required: true, ref: 'Organization', index: {unique: false}},
  birthDate: {bsonType: 'date'},
  // birthCountry: {bsonType: String, validate: [isISO31661Alpha3, 'invalid country']},
  nationality: {
    bsonType: 'string',
    minLength: 2,
    maxLength: 2,
    validate: [isISO31661Alpha2, 'invalid nationality']
  },
  gender: {bsonType: 'string', required: false, enum: ['male', 'female', 'other']},
  homePlace: placeSchema,
  hasAcceptedTerms: {bsonType: 'bool', required: false},
  hasAcceptedTermsAt: {bsonType: 'date', required: false},
  hasAcceptedPrivacy: {bsonType: 'bool', required: false},
  hasAcceptedPrivacyAt: {bsonType: 'date', required: false}
};

const plugins = [clientProfileBehavior, ...defaultPlugins];

export default class ClientModel extends Model<Client> {
  static modelName = 'Client';
  static schema = schema;
  static plugins = plugins;
}
