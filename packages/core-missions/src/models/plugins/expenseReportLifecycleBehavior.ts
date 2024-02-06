import {Enrollment, Expense, ExpenseReport} from '@joonca/typings';
import {Model, ObjectId, log} from '@mongozest/core';
import createError from 'http-errors';
import {calculateExpense, calculateExpenseTotals} from 'src/utils/mission';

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
      const expenseReport = await expenseReportModel.findOne(
        {enrollment: enrollment._id},
        {projection: {isClosed: 1, isApproved: 1}}
      );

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
          status: statusRole === 'worker' ? 'approvedByWorker' : 'approvedByClient',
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
            $set: {status: statusRole === 'worker' ? 'approvedByWorker' : 'approvedByClient', statusRole, user: userId}
          }
        );
      }
      return {ok: 1, n: 1};
    },
    editExpenseItem: async (expenseReportId?: string, expense: Expense) => {},
    deleteExpenseItem: async (expenseReportId?: string, expense: Expense) => {
      //if all expense items are deleted, then delete the expense report
    }
  });
};
