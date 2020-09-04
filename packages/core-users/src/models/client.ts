// https://github.com/hapijs/joi/blob/v13.7.0/API.md
import {Model, ObjectId, Schema} from '@mongozest/core';
import {isISO31661Alpha2} from 'validator';
import defaultPlugins from './plugins/defaultPlugins';
import {placeSchema} from './schemas';
import clientProfileBehavior from './plugins/clientProfileBehavior';

// export interface MissionSchema extends MissionSchemaDatesProps, MissionSchemaStatusProps, CreatedByPluginProps {
export interface Client extends Document {
  user: ObjectId;
  birthDate: Date;
  nationality: string;
  gender: string;
  hasAcceptedTerms: boolean;
  hasAcceptedTermsAt: Date;
  hasAcceptedPrivacy: boolean;
  hasAcceptedTermsAT: Date;
}

const schema: Schema<Client> = {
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

export default class ClientModel extends Model {
  static modelName = 'Client';
  static schema = schema;
  static plugins = plugins;
}
