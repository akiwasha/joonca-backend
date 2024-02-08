import type {
  ExpenseReport,
  ExpenseReportStatusPluginProps,
  ExpenseStatus,
  ExpenseStatusHistoryItem,
  User
} from '@joonca/typings';
import {JsonSchema, JsonSchemaProperties, Model, log} from '@mongozest/core';
import assert from 'assert';
import createHttpError from 'http-errors';
import {getDefaultReportStatus} from 'src/utils/mission';

export const EXPENSE_OPENED_STATUS_ENUM: Array<ExpenseStatus> = [
  'rejected',
  'submitted',
  'approvedByWorker',
  'approvedByClient',
  'rejectedByWorker',
  'rejectedByClient'
];
export const EXPENSE_CLOSED_STATUS_ENUM: Array<ExpenseStatus> = ['approved'];
export const EXPENSE_STATUS_ENUM: Array<ExpenseStatus> = [...EXPENSE_OPENED_STATUS_ENUM, ...EXPENSE_CLOSED_STATUS_ENUM];

export const EXPENSE_DEFAULT_STATUS: ExpenseStatus = 'submitted';

export const expenseStatusHistoryItemSchema: JsonSchema<ExpenseStatusHistoryItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    status: {bsonType: 'string', enum: EXPENSE_STATUS_ENUM, required: true},
    date: {bsonType: 'date', default: Date.now, required: true},
    role: {bsonType: 'string', enum: ['worker', 'client', 'admin'], required: true},
    user: {bsonType: 'objectId', ref: 'User', required: true}
  }
};

// Actual plugin schema

const schemaProps: JsonSchemaProperties<ExpenseReportStatusPluginProps> = {
  status: {
    bsonType: 'string',
    required: true,
    enum: EXPENSE_STATUS_ENUM,
    default: EXPENSE_DEFAULT_STATUS
  },
  statusDate: {bsonType: 'date', required: true, default: () => new Date()},
  statusRole: {bsonType: 'string', required: true, enum: ['worker', 'client', 'admin'], default: 'worker'},
  statusHistory: {bsonType: 'array', required: true, items: expenseStatusHistoryItemSchema, default: []},
  // Pseudo-Virtuals
  isApproved: {bsonType: 'bool', default: false},
  isClosed: {bsonType: 'bool', default: false}, // no more status changes allowed
  approvedAt: {bsonType: 'date', required: false}
};

export const expenseReportStatusPlugin = (model: Model<ExpenseReport>): void => {
  model.addSchemaProperties(schemaProps);

  const getVirtualsForStatus = (status: ExpenseStatus, statusDate: Date) => {
    assert(EXPENSE_STATUS_ENUM.includes(status), `Unexpected expense report status="${status}"`);
    const virtuals = {
      // isClosed: EXPENSE_CLOSED_STATUS_ENUM.includes(status)
    };
    switch (status) {
      case 'approved':
        Object.assign(virtuals, {isApproved: true, approvedAt: statusDate});
        break;
      case 'submitted':
      case 'approvedByWorker':
      case 'approvedByClient':
      case 'rejected':
        Object.assign(virtuals, {isApproved: false});
        break;
      default:
        break;
    }
    return virtuals;
  };

  // Insertion virtuals
  model.pre('insert', async (_operation, document) => {
    log(`insert ${JSON.stringify(document)}`);
    const {status = EXPENSE_DEFAULT_STATUS, statusRole, statusDate = new Date(), user} = document;
    Object.assign(document, getVirtualsForStatus(status, statusDate));
    document.statusHistory = [{status, role: statusRole, date: statusDate, user}];
    document.expenseItems[0].status = getDefaultReportStatus(statusRole);
    document.expenseItems[0].statusRole = statusRole;
    document.expenseItems[0].statusHistory = [{status, role: statusRole, date: statusDate, user}];
  });

  // Update virtuals
  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set && update.$set.status) {
      const doc = await model.findOne(_filter, {projection: {status: 1}});
      if (!doc || update.$set.status === doc.status) {
        return;
      }
      const {status, statusRole, user} = update.$set;
      if (!update.$push) {
        update.$push = {};
      }
      const updateDate = new Date();
      if (user && !statusRole) {
        const foundUser = await model.otherModel<User>('User').findOne({_id: user}, {projection: {role: 1}});
        if (!foundUser) {
          throw createHttpError(400);
        }
        Object.assign(update.$push, {
          statusHistory: {status, date: updateDate, role: foundUser.role, user},
          expenseItems: {
            ...update.$push.expenseItems,
            status,
            statusRole,
            statusDate: updateDate,
            statusHistory: [{status, date: updateDate, role: foundUser.role, user}],
            isApproved: false,
            isClosed: false
          }
        });
      } else {
        Object.assign(update.$push, {
          statusHistory: {status, date: updateDate, role: statusRole, user},
          expenseItems: {
            ...update.$push.expenseItems,
            status,
            statusRole,
            statusDate: updateDate,
            statusHistory: [{status, date: updateDate, role: statusRole, user}],
            isApproved: false,
            isClosed: false
          }
        });
      }
      Object.assign(update.$set, {statusDate: updateDate, user});
      Object.assign(update.$set, getVirtualsForStatus(status, updateDate));
    }
  });
  model.post('updateOne', async (_operation, _filter, update) => {
    if (update.$set && update.$set['expenseItems.$.status']) {
      const expenseReport = await model.findOne(_filter);
      if (!expenseReport) {
        return;
      }

      if (canApproveExpenseReport(expenseReport)) {
        const updateDate = new Date();
        const update = await model.updateOne(
          {_sid: expenseReport._sid},
          {
            $set: {
              status: 'approved',
              statusDate: updateDate,
              isApproved: true,
              isClosed: true,
              approvedAt: updateDate
            }
          }
        );
        log(`update result: ${JSON.stringify(update)}`);
      }
    }
  });
};

export const canApproveExpenseReport = (expenseReport: ExpenseReport): boolean => {
  if (expenseReport.isClosed) {
    return false;
  }
  return expenseReport.expenseItems.every((item) => item.isApproved);
};
