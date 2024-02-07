import {Enrollment, Expense, ExpenseReport, ExpenseStatus, UserRole} from '@joonca/typings';
import {Model, ObjectId, log} from '@mongozest/core';
import createError from 'http-errors';
import {calculateExpense, getDefaultReportStatus} from 'src/utils/mission';

export const expenseReportLifecycleBehavior = (model: Model<ExpenseReport>): void => {
  const expenseReportModel = model;

  model.addStatics({
    addExpenseItem: async (
      enrollment: Enrollment,
      userId: ObjectId,
      workerId: ObjectId,
      expense: Expense,
      statusRole: 'worker' | 'client'
    ) => {
      const expenseReport = await expenseReportModel.findOne({enrollment: enrollment._id}, {projection: {isClosed: 1}});

      if (expenseReport?.isClosed) {
        throw createError(400, 'Expense report is closed');
      }

      if (!expenseReport) {
        // we only need to calculate the single expense item totals in this case
        const {totalAmount, taxAmount, totalAmountIncludingTaxes} = calculateExpense(expense);
        //insert new report because it doesn't exist yet
        const newExpenseReport = {
          mission: enrollment.mission,
          enrollment: enrollment._id,
          worker: workerId,
          user: userId,
          organization: enrollment.organization,
          expenseItems: [{...expense}],
          totalAmount,
          taxAmount,
          totalAmountIncludingTaxes,
          status: getDefaultReportStatus(statusRole),
          statusRole
        } as ExpenseReport;
        await expenseReportModel.insertOne(newExpenseReport);
      } else {
        //update existing report
        await expenseReportModel.updateOne(
          {
            _id: expenseReport._id
          },
          {
            $push: {expenseItems: {...expense}},
            $set: {status: getDefaultReportStatus(statusRole), statusRole, user: userId}
          }
        );
      }
      return {ok: 1, n: 1};
    },
    editExpenseItem: async (
      expenseReportSid: string,
      expenseItemSid: string,
      expense: Expense,
      statusRole: UserRole
    ) => {
      const expenseReport = await expenseReportModel.findOne(
        {_sid: expenseReportSid},
        {projection: {isClosed: 1, expenseItems: 1}}
      );

      if (!expenseReport) {
        throw createError(404, 'Expense report not found');
      }

      if (expenseReport?.isClosed) {
        throw createError(400, 'Expense report is closed');
      }

      const expenseItem = expenseReport.expenseItems.find((item) => item._sid === expenseItemSid);
      if (!expenseItem) {
        throw createError(404, 'Expense item not found');
      }

      if (!expenseItem.statusRole || expenseItem.statusRole !== statusRole) {
        throw createError(400, 'You are not allowed to edit this expense item');
      }

      if (expenseItem.isClosed) {
        throw createError(400, 'Expense item is closed');
      }

      //update existing report
      const update = await expenseReportModel.updateOne(
        {
          _sid: expenseReportSid,
          'expenseItems._sid': expenseItemSid
        },
        {
          $set: {'expenseItems.$': {...expense}}
        }
      );
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    },
    validateExpenseItem: async (
      expenseReportSid: string,
      expenseItemSid: string,
      userId: string,
      statusRole: UserRole
    ) => {
      const expenseReport = await expenseReportModel.findOne(
        {_sid: expenseReportSid},
        {projection: {isClosed: 1, expenseItems: 1}}
      );

      if (!expenseReport) {
        throw createError(404, 'Expense report not found');
      }

      if (expenseReport?.isClosed) {
        throw createError(400, 'Expense report is closed');
      }

      const expenseItem = expenseReport.expenseItems.find((item) => item._sid === expenseItemSid);
      if (!expenseItem) {
        throw createError(404, 'Expense item not found');
      }

      if (expenseItem.isClosed) {
        throw createError(400, 'Expense item is closed');
      }

      checkStatus(expenseItem.status, statusRole);

      const updateDate = new Date();
      //update existing report
      const update = await expenseReportModel.updateOne(
        {
          _sid: expenseReportSid,
          'expenseItems._sid': expenseItemSid
        },
        {
          $set: {
            'expenseItems.$.status': 'approved',
            'expenseItems.$.statusRole': statusRole,
            'expenseItems.$.statusDate': updateDate,
            'expenseItems.$.isApproved': true,
            'expenseItems.$.isClosed': true,
            'expenseItems.$.approvedAt': updateDate
          },
          $push: {
            statusHistory: {
              status: statusRole === 'worker' ? 'approvedByWorker' : 'approvedByClient',
              role: statusRole,
              date: updateDate,
              user: userId
            },
            'expenseItems.$.statusHistory': {
              status: statusRole === 'worker' ? 'approvedByWorker' : 'approvedByClient',
              role: statusRole,
              date: updateDate,
              user: userId
            }
          }
        }
      );
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    },
    rejectExpenseItem: async (expenseReportId?: string, expense: Expense) => {},
    deleteExpenseItem: async (expenseReportId?: string, expense: Expense) => {
      //if all expense items are deleted, then delete the expense report
    }
  });
};

const checkStatus = (currentStatus: ExpenseStatus, validatorRole: UserRole) => {
  if (currentStatus === 'approved') {
    throw createError(400, 'Expense item already approved by both client and worker');
  }
  if (
    (currentStatus === 'approvedByClient' && validatorRole === 'client') ||
    (currentStatus === 'approvedByWorker' && validatorRole === 'worker')
  ) {
    throw createError(400, `Expense item is already approved by ${validatorRole}`);
  }
};
