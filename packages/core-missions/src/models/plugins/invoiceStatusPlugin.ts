import type {
  Invoice,
  InvoiceClosedStatus,
  InvoiceOpenedStatus,
  InvoiceStatus,
  InvoiceStatusHistoryItem,
  InvoiceStatusPluginProps,
  User
} from '@joonca/typings';
import {JsonSchema, JsonSchemaProperties, Model} from '@mongozest/core';
import assert from 'assert';
import createHttpError from 'http-errors';

const INVOICE_OPENED_STATUS_ENUM: Array<InvoiceStatus> = [
  'draft', // brouillon
  'submitted', // créée
  'paid' // payée
];
const INVOICE_CLOSED_STATUS_ENUM: Array<InvoiceStatus> = [
  'acknowledged', // paiement reçu
  'cancelled' // supprimé / avoir?
];

export const INVOICE_STATUS_ENUM: Array<InvoiceStatus> = [...INVOICE_OPENED_STATUS_ENUM, ...INVOICE_CLOSED_STATUS_ENUM];
export const INVOICE_DEFAULT_STATUS: InvoiceStatus = 'draft';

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

const schemaProps: JsonSchemaProperties<InvoiceStatusPluginProps> = {
  status: {bsonType: 'string', required: true, enum: INVOICE_STATUS_ENUM, default: INVOICE_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: () => new Date()},
  statusRole: {bsonType: 'string', required: true, enum: ['worker', 'client', 'admin'], default: 'client'}, // usually created by a client
  statusBy: {bsonType: 'objectId', ref: 'User', required: true, default: '${user}'},
  statusHistory: {bsonType: 'array', required: true, items: invoiceStatusHistoryItemSchema, default: []},
  // createdByRole: {bsonType: 'string', required: true, enum: ['worker', 'client'], default: 'client'}, // usually created by a client
  // Pseudo-Virtuals
  isDraft: {bsonType: 'bool', default: false},
  isClosed: {bsonType: 'bool', default: false}, // no more status changes allowed
  isPaid: {bsonType: 'bool', default: false},
  paidAt: {bsonType: 'date', required: false}
};

export const invoiceStatusPlugin = (model: Model<Invoice>): void => {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: InvoiceStatus, statusDate: Date) => {
    assert(INVOICE_STATUS_ENUM.includes(status), `Unexpected invoice status="${status}"`);
    const virtuals = {
      isClosed: INVOICE_CLOSED_STATUS_ENUM.includes(status)
    };
    switch (status) {
      case 'draft':
        Object.assign(virtuals, {isDraft: true});
        break;
      case 'submitted':
        Object.assign(virtuals, {isDraft: false});
        break;
      case 'paid':
        Object.assign(virtuals, {isPaid: true, paidAt: statusDate});
        break;
      default:
        break;
    }
    return virtuals;
  };

  // Insertion virtuals
  model.pre('insert', async (_operation, document) => {
    const {status = INVOICE_DEFAULT_STATUS, statusRole, statusDate = new Date(), user} = document;
    Object.assign(document, getVirtualsForStatus(status, statusDate));
    document.statusHistory = [{status, role: statusRole, date: statusDate, user}];
  });

  // Update virtuals
  model.pre('updateOne', async (_operation, _filter, update) => {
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
      if (updatedBy && !statusRole) {
        const foundUser = await model.otherModel<User>('User').findOne({_id: updatedBy}, {projection: {role: 1}});
        if (!foundUser) {
          throw createHttpError(400);
        }
        Object.assign(update.$push, {statusHistory: {status, date: updateDate, role: foundUser.role, user: updatedBy}});
      } else {
        Object.assign(update.$push, {statusHistory: {status, date: updateDate, role: statusRole, user: updatedBy}});
      }
      // Object.assign(update.$set, {statusHistory: [{status, date: updateDate, role: statusRole, user: updatedBy}]});
      Object.assign(update.$set, {statusDate: updateDate, statusBy: updatedBy});
      Object.assign(update.$set, getVirtualsForStatus(status, updateDate));
    }
  });
};
