import type {
  OrderForm,
  OrderFormStatus,
  OrderFormStatusHistoryItem,
  OrderFormStatusPluginProps,
  User
} from '@joonca/typings';
import {JsonSchema, JsonSchemaProperties, Model} from '@mongozest/core';
import assert from 'assert';
import createHttpError from 'http-errors';

const ORDERFORM_OPENED_STATUS_ENUM: Array<OrderFormStatus> = [
  'draft', // brouillon
  'submitted' // créée
];
const ORDERFORM_CLOSED_STATUS_ENUM: Array<OrderFormStatus> = [
  'acknowledged', // reçu
  'cancelled' // supprimé
];

export const ORDERFORM_STATUS_ENUM: Array<OrderFormStatus> = [
  ...ORDERFORM_OPENED_STATUS_ENUM,
  ...ORDERFORM_CLOSED_STATUS_ENUM
];
export const ORDERFORM_DEFAULT_STATUS: OrderFormStatus = 'draft';

export const orderFormStatusHistoryItemSchema: JsonSchema<OrderFormStatusHistoryItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: ORDERFORM_STATUS_ENUM, required: true},
    date: {bsonType: 'date', default: Date.now, required: true},
    role: {bsonType: 'string', enum: ['worker', 'client', 'admin'], required: true},
    user: {bsonType: 'objectId', ref: 'User', required: true}
  }
};

// Actual plugin schema

const schemaProps: JsonSchemaProperties<OrderFormStatusPluginProps> = {
  status: {bsonType: 'string', required: true, enum: ORDERFORM_STATUS_ENUM, default: ORDERFORM_DEFAULT_STATUS},
  statusDate: {bsonType: 'date', required: true, default: () => new Date()},
  statusRole: {bsonType: 'string', required: true, enum: ['worker', 'client', 'admin'], default: 'client'}, // usually created by a client
  statusBy: {bsonType: 'objectId', ref: 'User', required: true, default: '${user}'},
  statusHistory: {bsonType: 'array', required: true, items: orderFormStatusHistoryItemSchema, default: []},
  // createdByRole: {bsonType: 'string', required: true, enum: ['worker', 'client'], default: 'client'}, // usually created by a client
  // Pseudo-Virtuals
  isDraft: {bsonType: 'bool', default: false},
  isClosed: {bsonType: 'bool', default: false} // no more status changes allowed
};

export const orderFormStatusPlugin = (model: Model<OrderForm>): void => {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: OrderFormStatus, statusDate: Date) => {
    assert(ORDERFORM_STATUS_ENUM.includes(status), `Unexpected orderForm status="${status}"`);
    const virtuals = {
      isClosed: ORDERFORM_CLOSED_STATUS_ENUM.includes(status)
    };
    switch (status) {
      case 'draft':
        Object.assign(virtuals, {isDraft: true});
        break;
      case 'submitted':
        Object.assign(virtuals, {isDraft: false});
        break;
      default:
        break;
    }
    return virtuals;
  };

  // Insertion virtuals
  model.pre('insert', async (_operation, document) => {
    const {status = ORDERFORM_DEFAULT_STATUS, statusRole, statusDate = new Date(), user} = document;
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
