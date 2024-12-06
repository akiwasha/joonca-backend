import {Reminder} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {defaultPlugins} from './plugins';

const schema: Schema<Reminder> = {
  application: {bsonType: 'objectId', ref: 'Application', required: false},
  type: {bsonType: 'string', required: true, enum: ['confirmApplication']},
  sentCount: {bsonType: 'int', required: true},
  lastSentAt: {bsonType: 'date', required: true}
};

export default class ReminderModel extends Model {
  static modelName = 'Reminder';
  static schema = schema;
  static plugins = [...defaultPlugins];
}
