// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, JsonSchema} from '@mongozest/core';
import validator from 'validator';
import {placeSchema} from './schemas';
import type {Client} from '@joonca/typings';
import {defaultPlugins, clientProfileBehavior} from './plugins';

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
