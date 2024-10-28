import type {Expense, Invoice, InvoiceItem} from '@joonca/typings';
import {JsonSchema, Schema, Model} from '@mongozest/core';
import {defaultPlugins, invoiceLifecycleBehavior, invoiceNumberPlugin, invoiceStatusPlugin} from './plugins';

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
export const invoiceExtraLineSchema: JsonSchema<Expense> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    label: {bsonType: 'string', required: true},
    quantity: {bsonType: 'decimal', required: true, default: 1},
    price: {bsonType: 'decimal', required: true},
    vatApplicable: {bsonType: 'bool', required: false},
    taxPercent: {bsonType: 'decimal', required: true},
    taxAmount: {bsonType: 'decimal', required: true},
    totalAmount: {bsonType: 'decimal', required: true},
    totalAmountIncludingTaxes: {bsonType: 'decimal', required: true}
  }
};

const schema: Schema<Invoice> = {
  enrollment: {bsonType: 'objectId', ref: 'Enrollment', required: false},
  orderForm: {bsonType: 'objectId', ref: 'OrderForm', required: false},
  mission: {bsonType: 'objectId', ref: 'Mission', required: false},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: false},
  user: {bsonType: 'objectId', ref: 'User', required: false},
  worker: {bsonType: 'objectId', ref: 'Worker', required: false},
  timesheet: {bsonType: 'objectId', ref: 'Timesheet', required: false},

  number: {bsonType: 'string', required: false},
  customNumber: {bsonType: 'string', required: false},
  date: {bsonType: 'date', required: false},
  amount: {bsonType: 'decimal', required: false},
  amountExcludingTaxes: {bsonType: 'decimal', required: false},
  taxPercent: {bsonType: 'decimal', required: false},
  taxAmount: {bsonType: 'decimal', required: false},
  totalAmountIncludingTaxes: {bsonType: 'decimal', required: false},
  vatCollector: {bsonType: 'bool', required: false},
  periodStartsAt: {bsonType: 'date', required: false},
  periodEndsAt: {bsonType: 'date', required: false},
  description: {bsonType: 'string', required: false},
  customer: {
    bsonType: 'object',
    additionalProperties: false,
    required: false,
    properties: {_sid: {bsonType: 'string'}, name: {bsonType: 'string'}}
  },
  isManuallyEdited: {bsonType: 'bool', required: false},
  isCreditNote: {bsonType: 'bool', required: false},
  items: {
    bsonType: 'array',
    required: false,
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
  nomenclature: {bsonType: 'string', required: false},

  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'}
};

export default class InvoiceModel extends Model {
  static modelName = 'Invoice';
  static schema = schema;
  static plugins = [...defaultPlugins, invoiceStatusPlugin, invoiceLifecycleBehavior, invoiceNumberPlugin];
  static indexes = [[{provider: 1, providerId: 1}, {unique: true}]];
}
