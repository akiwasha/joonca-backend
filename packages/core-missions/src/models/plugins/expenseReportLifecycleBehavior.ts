import {wardenQueue} from '@joonca/service-warden';
import {Enrollment, Expense, ExpenseItem, ExpenseReport, ExpenseStatus, Timesheet, UserRole} from '@joonca/typings';
import {Model, ObjectId, log} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import {calculateExpense, getDefaultReportStatus} from 'src/utils/mission';

export const expenseReportLifecycleBehavior = (model: Model<ExpenseReport>): void => {
  const expenseReportModel = model;

  model.addStatics({
    editExpenseReport: async (
      expenseReportSid: string,
      expenseReportUpdate: {itinerary: string; kilometres: string}
    ) => {
      const expenseReport = await expenseReportModel.findOne(
        {_sid: expenseReportSid},
        {projection: {isClosed: 1, expenseItems: 1}}
      );

      assertExpenseReportExists(expenseReport);
      assertExpenseReportIsEditable(expenseReport);

      //update existing report
      const update = await expenseReportModel.updateOne(
        {
          _sid: expenseReportSid
        },
        {
          $set: {
            'carrefourData.itinerary': expenseReportUpdate.itinerary,
            'carrefourData.kilometres': expenseReportUpdate.kilometres
          }
        }
      );
      const {ok, n, nModified} = update.result;
      return {ok, n, nModified};
    },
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
          position: enrollment.position,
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
        const result = await expenseReportModel.insertOne(newExpenseReport);
        log(`Created expense report ${result.insertedId} for enrollment ${enrollment._id}`);
        await expenseReportModel
          .otherModel<Enrollment>('Enrollment')
          .updateOne({_id: enrollment._id}, {$set: {expenseReport: result.insertedId}});
        // add expenseReport ref to timesheet if it exists
        const timesheetUpdateResult = await expenseReportModel
          .otherModel<Timesheet>('Timesheet')
          .updateOne({enrollment: enrollment._id}, {$set: {expenseReport: result.insertedId}});
        if (timesheetUpdateResult.matchedCount !== 0) {
          log(`Attached expense report ${result.insertedId} to timesheet of enrollment ${enrollment._id}`);
        }
      } else {
        const newExpenseItem = {
          ...expense,
          status: getDefaultReportStatus(statusRole),
          statusRole,
          statusDate: new Date()
        };
        //update existing report
        await expenseReportModel.updateOne(
          {
            _id: expenseReport._id
          },
          {
            $push: {expenseItems: newExpenseItem},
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

      assertExpenseReportExists(expenseReport);
      assertExpenseReportIsEditable(expenseReport);
      const expenseItem = findExpenseItem(expenseReport, expenseItemSid);
      assertIsAllowedToEditExpenseItem(expenseItem, statusRole);
      assertExpenseItemIsEditable(expenseItem);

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

      assertExpenseReportExists(expenseReport);
      assertExpenseReportOpen(expenseReport);
      const expenseItem = findExpenseItem(expenseReport, expenseItemSid);
      assertExpenseItemOpen(expenseItem);
      checkIfApprovable(expenseItem.status, statusRole);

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
    rejectExpenseItem: async (
      expenseReportSid: string,
      expenseItemSid: string,
      userId: string,
      statusRole: UserRole
    ) => {
      const expenseReport = await expenseReportModel.findOne(
        {_sid: expenseReportSid},
        {projection: {isClosed: 1, expenseItems: 1}}
      );

      assertExpenseReportExists(expenseReport);
      assertExpenseReportOpen(expenseReport);
      const expenseItem = findExpenseItem(expenseReport, expenseItemSid);
      assertExpenseItemOpen(expenseItem);
      checkIfRejectable(expenseItem.status, statusRole);

      const updateDate = new Date();
      const newStatus = statusRole === 'worker' ? 'rejectedByWorker' : 'rejectedByClient';
      //update existing report
      const update = await expenseReportModel.updateOne(
        {
          _sid: expenseReportSid,
          'expenseItems._sid': expenseItemSid
        },
        {
          $set: {
            'expenseItems.$.status': newStatus,
            'expenseItems.$.statusRole': statusRole,
            'expenseItems.$.statusDate': updateDate
          },
          $push: {
            statusHistory: {
              status: newStatus,
              role: statusRole,
              date: updateDate,
              user: userId
            },
            'expenseItems.$.statusHistory': {
              status: newStatus,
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
    deleteExpenseItem: async (expenseReportSid: string, expenseItemSid: string, statusRole: UserRole) => {
      const expenseReport = await expenseReportModel.findOne(
        {_sid: expenseReportSid},
        {projection: {isClosed: 1, expenseItems: 1, enrollment: 1}}
      );

      assertExpenseReportExists(expenseReport);
      assertExpenseReportOpen(expenseReport);
      const expenseItem = findExpenseItem(expenseReport, expenseItemSid);
      assertIsAllowedToEditExpenseItem(expenseItem, statusRole);

      //update existing report
      await expenseReportModel.updateOne(
        {
          _sid: expenseReportSid
        },
        {
          $pull: {expenseItems: {_sid: expenseItemSid}}
        }
      );

      return {ok: 1, n: 1};
    },
    manuallyCloseExpenseReport: async (expenseReportSid: string) => {
      const expenseReport = await expenseReportModel.findOne(
        {_sid: expenseReportSid},
        {projection: {isClosed: 1, expenseItems: 1, enrollment: 1}}
      );

      const updateDate = new Date();

      if (expenseReport?.isClosed) {
        throw new Error('ExpenseReport is already closed');
      }

      //update existing report
      await expenseReportModel.updateOne(
        {
          _sid: expenseReportSid
        },
        {
          $set: {
            status: 'rejectedByClient',
            statusDate: updateDate,
            isApproved: false,
            isClosed: true,
            approvedAt: updateDate
          }
        }
      );

      const foundTimesheet = await model
        .otherModel<Timesheet>('Timesheet')
        .findOne(
          {expenseReport: expenseReport?._id},
          {projection: {_id: 1, _sid: 1, user: 1, customNumber: 1, status: 1}}
        );

      if (foundTimesheet && foundTimesheet.status === 'validated') {
        const foundEnrollment = await model
          .otherModel<Enrollment>('Enrollment')
          .findOne({timesheet: foundTimesheet?._id}, {projection: {isClosed: 1}});
        if (!foundEnrollment?.isClosed) {
          // Close enrollment
          const {result: enrollmentResult} = await model.otherModel<Enrollment>('Enrollment').updateOne(
            {timesheet: foundTimesheet?._id},
            {
              $set: {status: 'completed', updatedBy: foundTimesheet.user}
            }
          );
          if (!enrollmentResult.n) {
            throw createError(412);
          }
          log(
            `ExpenseReportStatusplugin: Creating invoice for timesheet _sid=${foundTimesheet._sid} with customNumber=${foundTimesheet.customNumber}`
          );
          await wardenQueue.add('createInvoiceFromTimesheet', {
            timesheetSid: foundTimesheet?._sid,
            customNumber: foundTimesheet?.customNumber
          });
        }
      }

      return {ok: 1, n: 1};
    }
  });
};

const assertExpenseReportExists = (expenseReport: ExpenseReport | null) => {
  if (!expenseReport) {
    throw createError(404, 'Expense report not found');
  }
};

const assertExpenseReportOpen = (expenseReport: ExpenseReport | null) => {
  if (expenseReport?.isClosed) {
    throw createError(400, 'Expense report is closed');
  }
};

const assertExpenseReportIsEditable = (expenseReport: ExpenseReport | null) => {
  if (expenseReport?.isClosed || expenseReport?.isApproved) {
    const status = expenseReport.isClosed ? 'closed' : 'approved';
    throw createError(400, `Expense report cannot be edited because it is already ${status} `);
  }
};

const assertIsAllowedToEditExpenseItem = (expenseItem: ExpenseItem, statusRole: UserRole) => {
  //check the first statusRole of the expenseItem in the statusHistory to determine which role created it
  if (expenseItem.statusHistory[0].role !== statusRole) {
    throw createError(400, 'You are not allowed to edit this expense item because you are not its creator');
  }
};

const assertExpenseItemOpen = (expenseItem: ExpenseItem) => {
  if (expenseItem.isClosed) {
    throw createError(400, 'Expense item is closed');
  }
};

const assertExpenseItemIsEditable = (expenseItem: ExpenseItem) => {
  if (expenseItem.isClosed || expenseItem.isApproved) {
    const status = expenseItem.isClosed ? 'closed' : 'approved';
    throw createError(400, `Expense item cannot be edited because it is already ${status}`);
  }
};

const findExpenseItem = (expenseReport: ExpenseReport | null, expenseItemSid: string): ExpenseItem => {
  const expenseItem = expenseReport?.expenseItems.find((item) => item._sid === expenseItemSid);
  if (!expenseItem) {
    throw createError(404, 'Expense item not found');
  }
  return expenseItem;
};

const checkIfApprovable = (currentStatus: ExpenseStatus, validatorRole: UserRole) => {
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

const checkIfRejectable = (currentStatus: ExpenseStatus, validatorRole: UserRole) => {
  if (currentStatus === 'rejected') {
    throw createError(400, 'Expense item already rejected');
  }
  if (
    (currentStatus === 'rejectedByClient' && validatorRole === 'client') ||
    (currentStatus === 'rejectedByWorker' && validatorRole === 'worker')
  ) {
    throw createError(400, `Expense item is already rejected by ${validatorRole}`);
  }
};
