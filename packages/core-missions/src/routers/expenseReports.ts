import {
  populateUserClient,
  populateUserWorker,
  requireAdminUser,
  requireClientUser,
  requireWorkerUser
} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {compose} from 'compose-middleware';
import {Router, Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {clientOrganizationPlugin, defaultPlugins} from './plugins';
import {log} from '@mongozest/core';

const router: Router = createRouter();
export default router;

/** Worker Api */
router.get(
  '/worker/expensereports',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const ExpenseReport = db.model('ExpenseReport');
    const {_id: workerId} = req?.user?.worker;
    const expenseReports = await ExpenseReport.find(
      {worker: workerId}
      //   {projection: WORKER_INVOICE_PROJECTION, population: WORKER_INVOICE_POPULATION}
    );
    res.json(expenseReports);
  })
);

router.get(
  '/worker/expensereports/:enrollmentId',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const ExpenseReport = db.model('ExpenseReport');
    const {enrollmentId} = req.params;
    const result = await ExpenseReport.findOne(
      {enrollment: enrollmentId}
      //   {projection: WORKER_INVOICE_PROJECTION, population: WORKER_INVOICE_POPULATION}
    );
    if (!result) {
      throw createError(404);
    }
    res.json(result);
  })
);

// worker adds an expense item (report is created if it doesn't exist yet)
router.post(
  '/worker/expensereports/:enrollment/item',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {enrollment: enrollmentId} = req.params;
    const Enrollment = db.model('Enrollment');
    const ExpenseReport = db.model('ExpenseReport');

    //check if enrollment exists
    const enrollment = await Enrollment.findOne(
      {_id: enrollmentId},
      {projection: {organization: 1, mission: 1, worker: 1, position: 1}}
    );
    if (!enrollment) {
      throw createError(404, 'Enrollment does not exist');
    }
    const expenseReport = await ExpenseReport.addExpenseItem(
      enrollment,
      req?.user?._id,
      req?.user?.worker._id,
      req.body,
      'worker'
    );

    res.json(expenseReport);
  })
);

// worker edits an expense item
router.patch(
  '/worker/expensereports/:expenseReport/:expenseItem',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid, expenseItem: expenseItemSid} = req.params;

    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.editExpenseItem(expenseReportSid, expenseItemSid, req.body, 'worker');

    res.json(expenseReport);
  })
);

// worker validates an expense item
router.post(
  '/worker/expensereports/:expenseReport/:expenseItem/validate',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid, expenseItem: expenseItemSid} = req.params;

    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.validateExpenseItem(
      expenseReportSid,
      expenseItemSid,
      req?.user?._id,
      'worker'
    );

    res.json(expenseReport);
  })
);

// worker rejects an expense item
router.post(
  '/worker/expensereports/:expenseReport/:expenseItem/reject',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid, expenseItem: expenseItemSid} = req.params;

    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.rejectExpenseItem(
      expenseReportSid,
      expenseItemSid,
      req?.user?._id,
      'worker'
    );

    res.json(expenseReport);
  })
);

// worker deletes an expense item
router.delete(
  '/worker/expensereports/:expenseReport/:expenseItem',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid, expenseItem: expenseItemSid} = req.params;

    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.deleteExpenseItem(expenseReportSid, expenseItemSid, 'worker');

    res.json(expenseReport);
  })
);

/** Client API */
// router.get(
//   '/client/expensereports/:_sid',
//   requireClientUser,
//   populateUserClient({_id: 1}),
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const ExpenseReport = db.model('ExpenseReport');
//     const {_sid: expenseReportSid} = req.params;
//     const result = await ExpenseReport.findOne(
//       {_sid: expenseReportSid}
//       //   {projection: WORKER_INVOICE_PROJECTION, population: WORKER_INVOICE_POPULATION}
//     );
//     if (!result) {
//       throw createError(404);
//     }
//     res.json(result);
//   })
// );

// client adds an expense item (report is created if it doesn't exist yet)
router.post(
  '/client/expensereports/:enrollment/item',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {enrollment: enrollmentId} = req.params;
    const Enrollment = db.model('Enrollment');
    const ExpenseReport = db.model('ExpenseReport');

    //check if enrollment exists
    const enrollment = await Enrollment.findOne(
      {_id: enrollmentId},
      {projection: {organization: 1, mission: 1, worker: 1, position: 1}}
    );
    if (!enrollment) {
      throw createError(404, 'Enrollment does not exist');
    }
    const expenseReport = await ExpenseReport.addExpenseItem(
      enrollment,
      req?.user?._id,
      enrollment.worker,
      req.body,
      'client'
    );

    res.json(expenseReport);
  })
);

// client edits an expense item
router.patch(
  '/client/expensereports/:expenseReport/:expenseItem',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid, expenseItem: expenseItemSid} = req.params;

    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.editExpenseItem(expenseReportSid, expenseItemSid, req.body, 'client');

    res.json(expenseReport);
  })
);

// client validates an expense item
router.post(
  '/client/expensereports/:expenseReport/:expenseItem/validate',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid, expenseItem: expenseItemSid} = req.params;

    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.validateExpenseItem(
      expenseReportSid,
      expenseItemSid,
      req?.user?._id,
      'client'
    );

    res.json(expenseReport);
  })
);

// client rejects an expense item
router.post(
  '/client/expensereports/:expenseReport/:expenseItem/reject',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid, expenseItem: expenseItemSid} = req.params;

    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.rejectExpenseItem(
      expenseReportSid,
      expenseItemSid,
      req?.user?._id,
      'client'
    );

    res.json(expenseReport);
  })
);

// client deletes an expense item
router.delete(
  '/client/expensereports/:expenseReport/:expenseItem',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid, expenseItem: expenseItemSid} = req.params;

    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.deleteExpenseItem(expenseReportSid, expenseItemSid, 'client');

    res.json(expenseReport);
  })
);

// Client resource

createResource('ExpenseReport', {
  router,
  middleware: compose([requireClientUser, populateUserClient({})]),
  plugins: [...defaultPlugins, clientOrganizationPlugin],
  paths: ['/client/expensereports', '/client/missions/:mission/expensereports']
}).build();

// Admin resource

createResource('ExpenseReport', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: ['/expensereports', '/missions/:mission/expensereports', '/workers/:worker/expensereports'],
  params: {
    mission: async (_sid: string, model: any) => {
      const missionId = await model.otherModel('Mission').lazyIdFromSid(_sid);
      if (!missionId) {
        throw createError(404);
      }
      return {mission: missionId};
    },
    worker: async (_sid: string, model: any) => {
      const workerId = await model.otherModel('Worker').lazyIdFromSid(_sid);
      if (!workerId) {
        throw createError(404);
      }
      return {worker: workerId};
    }
  }
}).build();
