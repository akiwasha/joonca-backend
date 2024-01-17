import type {Invoice, InvoiceExtraLine, InvoiceItem} from '@joonca/typings';
import {JsonSchema, Schema, Model} from '@mongozest/core';
import {defaultPlugins, invoiceLifecycleBehavior, invoiceStatusPlugin} from './plugins';

export const invoiceItemSchema: JsonSchema<InvoiceItem> = {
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
export const invoiceExtraLineSchema: JsonSchema<InvoiceExtraLine> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    label: {bsonType: 'string', required: true},
    quantity: {bsonType: 'decimal', required: true, default: 1},
    price: {bsonType: 'decimal', required: true},
    vatApplicable: {bsonType: 'bool', required: true},
    taxPercent: {bsonType: 'decimal', required: true},
    taxAmount: {bsonType: 'decimal', required: true},
    totalAmount: {bsonType: 'decimal', required: true},
    totalAmountIncludingTaxes: {bsonType: 'decimal', required: true}
  }
};

const schema: Schema<Invoice> = {
  enrollment: {bsonType: 'objectId', ref: 'Enrollment', required: true},
  orderForm: {bsonType: 'objectId', ref: 'OrderForm', required: true},
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},
  timesheet: {bsonType: 'objectId', ref: 'Timesheet', required: true},

  number: {bsonType: 'string', required: true},
  customNumber: {bsonType: 'string', required: false},
  date: {bsonType: 'date', required: true},
  amount: {bsonType: 'decimal', required: true},
  amountExcludingTaxes: {bsonType: 'decimal', required: true},
  taxPercent: {bsonType: 'decimal', required: true},
  taxAmount: {bsonType: 'decimal', required: true},
  totalAmountIncludingTaxes: {bsonType: 'decimal', required: true},
  vatCollector: {bsonType: 'bool', required: true},
  periodStartsAt: {bsonType: 'date', required: false},
  periodEndsAt: {bsonType: 'date', required: false},
  description: {bsonType: 'string', required: false},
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
    items: invoiceItemSchema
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
      orderForm: {bsonType: 'object', additionalProperties: true},
      locals: {bsonType: 'object', additionalProperties: true}
    }
  },
  file: {bsonType: 'string', file: true},

  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'}
};

export default class InvoiceModel extends Model {
  static modelName = 'Invoice';
  static schema = schema;
  static plugins = [...defaultPlugins, invoiceStatusPlugin, invoiceLifecycleBehavior];
  static indexes = [
    [{mission: 1, worker: 1}, {unique: true}],
    [{provider: 1, providerId: 1}, {unique: true}]
  ];
}
