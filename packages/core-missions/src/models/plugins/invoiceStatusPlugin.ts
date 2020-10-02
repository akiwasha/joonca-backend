import {Model, JsonSchema, SchemaProperties} from '@mongozest/core';
import type {FilterQuery, UpdateQuery} from 'mongodb';
// import type {Invoice} from '@joonca/typings';
import type {
  Invoice,
  InvoiceClosedStatus,
  InvoiceOpenedStatus,
  InvoiceStatus,
  InvoiceStatusHistoryItem,
  InvoiceStatusPluginProps
} from '@joonca/typings';
import assert from 'assert';

// Status

const INVOICE_OPENED_STATUS_ENUM: Array<InvoiceOpenedStatus> = [
  'draft', // brouillon
  'submitted', // créée
  'paid' // payée
];
const INVOICE_CLOSED_STATUS_ENUM: Array<InvoiceClosedStatus> = [
  'acknowledged', // paiement reçu
  'cancelled' // supprimé / avoir?
];

// Status defaults

export const INVOICE_STATUS_ENUM: Array<InvoiceStatus> = [...INVOICE_OPENED_STATUS_ENUM, ...INVOICE_CLOSED_STATUS_ENUM];
export const INVOICE_DEFAULT_STATUS: InvoiceStatus = 'draft';

// Status history schema

export const invoiceStatusHistoryItemSchema: JsonSchema<InvoiceStatusHistoryItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: INVOICE_STATUS_ENUM, required: true},
    date: {bsonType: 'date', default: Date.now, required: true},
    role: {bsonType: 'string', enum: ['worker', 'client', 'admin'], required: true},
    user: {bsonType: 'objectId', ref: 'User', required: true}
  }
};

// Actual plugin schema

const schemaProps: SchemaProperties<InvoiceStatusPluginProps> = {
  status: {bsonType: 'string', required: true, enum: INVOICE_STATUS_ENUM, default: INVOICE_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: Date.now},
  statusRole: {bsonType: 'string', required: true, enum: ['worker', 'client', 'admin'], default: 'client'}, // usually created by a client
  statusBy: {bsonType: 'objectId', ref: 'User', required: true, default: '${user}'},
  statusHistory: {bsonType: 'array', required: true, items: invoiceStatusHistoryItemSchema, default: []},
  // createdByRole: {bsonType: 'string', required: true, enum: ['worker', 'client'], default: 'client'}, // usually created by a client
  // Pseudo-Virtuals
  isClosed: {bsonType: 'bool', default: false}, // no more status changes allowed
  isPaid: {bsonType: 'bool', default: false},
  paidAt: {bsonType: 'date', required: false}
};

export const invoiceStatusPlugin = <TSchema extends Invoice = Invoice>(model: Model<TSchema>): void => {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: InvoiceStatus, statusDate: Date) => {
    assert(INVOICE_STATUS_ENUM.includes(status), `Unexpected invoice status="${status}"`);
    if (status === 'paid') {
      return {isClosed: false, isPaid: true, paidAt: statusDate};
    }
    if (INVOICE_CLOSED_STATUS_ENUM.includes(status as InvoiceClosedStatus)) {
      return {isClosed: true};
    }
    if (INVOICE_OPENED_STATUS_ENUM.includes(status as InvoiceOpenedStatus)) {
      return {isClosed: false};
    }
  };

  // Insertion virtuals
  model.pre('insert', async (doc: TSchema) => {
    const {status = INVOICE_DEFAULT_STATUS, statusRole, statusDate = new Date(), user} = doc;
    Object.assign(doc, getVirtualsForStatus(status, statusDate));
    doc.statusHistory = [{status, role: statusRole, date: statusDate, user}];
    // doc.createdByRole = statusRole;
  });

  // Update virtuals
  model.pre('updateOne', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
    if (update.$set && update.$set.status) {
      const doc = await model.findOne(_filter, {projection: {status: 1}});
      if (!doc || update.$set.status === doc.status) {
        return;
      }
      const {status, statusRole, updatedBy} = update.$set;
      if (!update.$push) {
        update.$push = {};
      }
      const updateDate = new Date();
      Object.assign(update.$push, {statusHistory: {status, date: updateDate, role: statusRole, user: updatedBy}});
      // Object.assign(update.$set, {statusHistory: [{status, date: updateDate, role: statusRole, user: updatedBy}]});
      Object.assign(update.$set, {statusDate: updateDate, statusBy: updatedBy});
      Object.assign(update.$set, getVirtualsForStatus(status, updateDate));
    }
  });
};
