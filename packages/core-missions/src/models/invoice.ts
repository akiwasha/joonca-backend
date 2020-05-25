import {Model, JsonSchema, Schema, ObjectId} from '@mongozest/core';
import defaultPlugins from './plugins/defaultPlugins';
// import invoiceStatusPlugin, {InvoiceStatusProps} from './plugins/invoiceStatusPlugin';
import {CreatedByPluginProps} from '@mgcrea/mongozest/src/plugins/createdByPlugin';
import invoiceLifecycleBehavior from './plugins/invoiceLifecycleBehavior';

export interface BillableItem {
  amount: number;
  description: string;
  fullDescription: string;
  isDraft: boolean;
  quantity: number;
  taxPercent: number;
  totalAmount: number;
  totalAmountIncludingTaxes: number;
}

export const billableItemSchema: JsonSchema<BillableItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    amount: {bsonType: 'decimal', required: true},
    description: {bsonType: 'string', required: true},
    fullDescription: {bsonType: 'string', required: false},
    isDraft: {bsonType: 'bool', required: false},
    quantity: {bsonType: 'decimal', required: true, default: 1},
    taxPercent: {bsonType: 'decimal', required: true},
    totalAmount: {bsonType: 'decimal', required: true},
    totalAmountIncludingTaxes: {bsonType: 'decimal', required: true}
  }
};

export interface InvoiceData {
  enrollment: {[s: string]: any};
  mission: {[s: string]: any};
  organization: {[s: string]: any};
  user: {[s: string]: any};
  worker: {[s: string]: any};
  locals: {[s: string]: any};
}

export interface Invoice extends InvoiceStatusProps, CreatedByPluginProps {
  _id?: ObjectId;

  enrollment: ObjectId;
  mission: ObjectId;
  organization: ObjectId;
  position: ObjectId;
  user: ObjectId;
  worker: ObjectId;
  timesheet: ObjectId;

  isDraft: boolean;
  isPaid: boolean;

  number: string;
  date: Date;
  amount: number;
  amountExcludingTaxes: number;
  taxPercent: number;
  taxAmount: number;
  periodStartAt?: Date;
  periodEndAt?: Date;
  paidAt?: Date;
  description: string;

  items: Array<BillableItem>;
  data: InvoiceData;
  file?: string;

  provider: 'joonca' | 'ivalis';
  providerId: string;
}

const schema: Schema<Invoice> = {
  enrollment: {bsonType: 'objectId', ref: 'Enrollment', required: true},
  mission: {bsonType: 'objectId', ref: 'Mission', required: true},
  organization: {bsonType: 'objectId', ref: 'Organization', required: true},
  position: {bsonType: 'objectId', ref: 'Position', required: true},
  user: {bsonType: 'objectId', ref: 'User', required: true},
  worker: {bsonType: 'objectId', ref: 'Worker', required: true},
  timesheet: {bsonType: 'objectId', ref: 'Timesheet', required: true},

  isDraft: {bsonType: 'bool', default: false},
  isPaid: {bsonType: 'bool', default: false},

  number: {bsonType: 'string', required: true},
  date: {bsonType: 'date', required: true},
  amount: {bsonType: 'decimal', required: true},
  amountExcludingTaxes: {bsonType: 'decimal', required: true},
  taxPercent: {bsonType: 'decimal', required: true},
  taxAmount: {bsonType: 'decimal', required: true},
  periodStartsAt: {bsonType: 'date', required: false},
  periodEndsAt: {bsonType: 'date', required: false},
  paidAt: {bsonType: 'date', required: false},
  description: {bsonType: 'string', required: false},

  items: {
    bsonType: 'array',
    required: true,
    minItems: 1,
    items: billableItemSchema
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
  file: {bsonType: 'string', file: true},

  // Source
  provider: {bsonType: 'string', required: true, enum: ['joonca', 'ivalis'], default: 'joonca'},
  providerId: {bsonType: 'string', required: false, default: '${_sid}'}
};

export default class InvoiceModel extends Model {
  static modelName = 'Invoice';
  static schema = schema;
  static plugins = [...defaultPlugins, invoiceLifecycleBehavior];
  static indexes = [
    [{mission: 1, worker: 1}, {unique: true}],
    [{provider: 1, providerId: 1}, {unique: true}]
  ];
}
