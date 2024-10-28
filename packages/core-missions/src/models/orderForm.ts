import type {OrderForm, OrderFormItem} from '@joonca/typings';
import {JsonSchema, Schema, Model} from '@mongozest/core';
import {defaultPlugins, orderFormLifecycleBehavior, orderFormStatusPlugin} from './plugins';
import {invoiceExtraLineSchema} from './invoice';

export const orderFormItemSchema: JsonSchema<OrderFormItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    amount: {bsonType: 'decimal', required: true},
    description: {bsonType: 'string', required: true},
    fullDescription: {bsonType: 'string', required: false},
    isDraft: {bsonType: 'bool', required: false},
    quantity: {bsonType: 'decimal', required: true, default: 1},
    taxPercent: {bsonType: 'decimal', required: true},
    taxAmount: {bsonType: 'decimal', required: true},
    totalAmount: {bsonType: 'decimal', required: true},
    totalAmountIncludingTaxes: {bsonType: 'decimal', required: true}
  }
};

const schema: Schema<OrderForm> = {
  enrollment: {bsonType: 'objectId', ref: 'Enrollment', required: true},
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},
  timesheet: {bsonType: 'objectId', ref: 'Timesheet', required: false},
  amount: {bsonType: 'decimal', required: true},
  amountExcludingTaxes: {bsonType: 'decimal', required: true},
  customer: {
    bsonType: 'object',
    additionalProperties: false,
    required: false,
    properties: {_sid: {bsonType: 'string'}, name: {bsonType: 'string'}}
  },
  items: {
    bsonType: 'array',
    required: true,
    minItems: 1,
    items: orderFormItemSchema
  },
  invoiceExtraLines: {
    bsonType: 'array',
    required: false,
    items: invoiceExtraLineSchema
  },
  data: {
    bsonType: 'object',
    additionalProperties: false,
    properties: {
      enrollment: {bsonType: 'object', additionalProperties: true},
      mission: {bsonType: 'object', additionalProperties: true},
      organization: {bsonType: 'object', additionalProperties: true},
      user: {bsonType: 'object', additionalProperties: true},
      worker: {bsonType: 'object', additionalProperties: true},
      locals: {bsonType: 'object', additionalProperties: true}
    }
  },
  date: {bsonType: 'date', required: true},
  description: {bsonType: 'string', required: false},
  file: {bsonType: 'string', file: true},
  nomenclature: {bsonType: 'string', required: false},
  number: {bsonType: 'string', required: true},
  periodStartsAt: {bsonType: 'date', required: false},
  periodEndsAt: {bsonType: 'date', required: false},
  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'},
  taxPercent: {bsonType: 'decimal', required: true},
  taxAmount: {bsonType: 'decimal', required: true},
  totalAmountIncludingTaxes: {bsonType: 'decimal', required: true},
  vatCollector: {bsonType: 'bool', required: true}
};

export default class OrderFormModel extends Model {
  static modelName = 'OrderForm';
  static schema = schema;
  static plugins = [...defaultPlugins, orderFormStatusPlugin, orderFormLifecycleBehavior];
  static indexes = [
    [{mission: 1, worker: 1}, {unique: true}],
    [{provider: 1, providerId: 1}, {unique: true}]
  ];
}
