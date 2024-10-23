import type {
  Enrollment,
  ExpenseReport,
  ExpenseReportStatusPluginProps,
  ExpenseStatus,
  ExpenseStatusHistoryItem,
  Timesheet,
  User
} from '@joonca/typings';
import {JsonSchema, JsonSchemaProperties, Model, log} from '@mongozest/core';
import assert from 'assert';
import createHttpError from 'http-errors';
import {canApproveExpenseReport, getDefaultReportStatus} from 'src/utils/mission';
import {wardenQueue} from '@joonca/service-warden';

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
    user: {bsonType: 'objectId', ref: 'User', required: false}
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
    const {status = EXPENSE_DEFAULT_STATUS, statusRole, statusDate = new Date(), user} = document;
    Object.assign(document, getVirtualsForStatus(status, statusDate));
    document.statusHistory = [{status, role: statusRole, date: statusDate, user}];
    document.expenseItems[0].status = getDefaultReportStatus(statusRole);
    document.expenseItems[0].statusRole = statusRole;
    document.expenseItems[0].statusHistory = [{status, role: statusRole, date: statusDate, user}];
  });

  // Update virtuals
  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set && update.$set.isClosed) {
      return;
    }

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
      Object.assign(update.$set, {statusDate: updateDate});
      Object.assign(update.$set, getVirtualsForStatus(status, updateDate));
      delete update.$set.user;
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
        const foundTimesheet = await model
          .otherModel<Timesheet>('Timesheet')
          .findOne(
            {expenseReport: expenseReport._id},
            {projection: {_sid: 1, customNumber: 1, status: 1, enrollment: 1, user: 1}}
          );

        if (foundTimesheet && foundTimesheet.status === 'validated') {
          await model
            .otherModel<Enrollment>('Enrollment')
            .updateOne({_id: foundTimesheet.enrollment}, {$set: {status: 'completed', updatedBy: foundTimesheet.user}});
          log(
            `ExpenseReportStatusplugin: Creating invoice for timesheet _sid=${foundTimesheet._sid} with customNumber=${foundTimesheet.customNumber}`
          );
          await wardenQueue.add('createInvoiceFromTimesheet', {
            timesheetSid: foundTimesheet?._sid,
            customNumber: foundTimesheet?.customNumber
          });
        }
      }
    }
  });
};
