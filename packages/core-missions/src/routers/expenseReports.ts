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
import {Populated} from '@mongozest/core';
import {ExpenseReport} from '@joonca/typings';
import {formatCategoricalExpenseItemsListResponse} from 'src/utils/expenseReport';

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

// worker edits an expense report
router.patch(
  '/worker/expensereports/:expenseReport',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid} = req.params;

    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.editExpenseReport(expenseReportSid, req.body);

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

// Client forces expenseReport closing
router.post(
  '/client/expensereports/:expenseReport/forceClose',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {expenseReport: expenseReportSid} = req.params;
    const ExpenseReport = db.model('ExpenseReport');
    const expenseReport = await ExpenseReport.manuallyCloseExpenseReport(expenseReportSid);
    res.json(expenseReport);
  })
);

//Custom request with Api Key (used for Carrefour)
router.get(
  '/expensereports/carrefour',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const ExpenseReport = db.model('ExpenseReport');
    const ApiKey = db.model('ApiKey');
    const requestApiKey = req.headers.authorization;
    if (!requestApiKey) {
      throw new Error('Api key is required!');
    }
    const isValidApiKey = await ApiKey.findOne({key: requestApiKey});
    if (!isValidApiKey) {
      res.status(403).json([]);
      return;
    }
    const expenseReports = await ExpenseReport.findMany(
      {organization: '61e88088287f7d14e8aae1e2'},
      {population: {mission: 1, user: 1}}
    );

    const carrefourExpenseReports = expenseReports.filter(
      (report: Populated<ExpenseReport>) => report.mission.isCarrefourMission
    );
    const formattedReports = formatCategoricalExpenseItemsListResponse(carrefourExpenseReports);

    res.json(formattedReports);
  })
);

//dev only
router.get(
  '/expensereports/carrefour/fixture',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const ExpenseReport = db.model('ExpenseReport');
    const ApiKey = db.model('ApiKey');
    const requestApiKey = req.headers.authorization;
    if (!requestApiKey) {
      throw new Error('Api key is required!');
    }
    const isValidApiKey = await ApiKey.findOne({key: requestApiKey});
    if (!isValidApiKey) {
      res.status(403).json([]);
      return;
    }
    const fixture = [
      {
        Session: '585879',
        'Votre nom ?': 'VINCENT Pierre',
        Date: '2024-10-22T16:06:05.188Z',
        Magasin: 'CARREFOUR CLAIRA',
        Statut: 'Valid\u00e9',
        'Total Frais': 89,
        Itineraire: 'Paris - Caen',
        Kilometres: 256,
        'ETAPE DE FORMATION CONCERNEE': 'SUPPLY CHAIN',
        'MONTANT Location de voiture': 0,
        'MONTANT Carburant': 65,
        'MONTANT IK': 24,
        'MONTANT Peage': 0,
        'MONTANT Avion': 0,
        'MONTANT Train': 0,
        'MONTANT Taxi Uber': 0,
        'MONTANT Hotel': 0,
        'MONTANT Petit-Dejeuner': 0,
        'MONTANT Repas midi': 0,
        'MONTANT Repas soir': 0,
        'MONTANT Parking': 0,
        'MONTANT Autres Transports en commun': 0,
        'MONTANT Tunnel': 0,
        'DOC Mappy':
          'http://localhost:3000/storage/files/contents/protected/63372169f6d14d8211e1974d/.tmp/expensereports/302b4a7afc81a4e91642c5cb9ebac201/expenseitems/undefined-page1.jpeg, http://localhost:3000/storage/files/contents/protected/63372169f6d14d8211e1974d/.tmp/expensereports/0add026dc4171e4279bc3d8a243147db/expenseitems/undefined-page2.jpeg',
        'DOC Location de voiture': '',
        'DOC Carburant':
          'http://localhost:3000/storage/files/contents/protected/63372169f6d14d8211e1974d/.tmp/expensereports/00132aa62c39ac70bb8fc5709d92f23d/expenseitems/undefined-page1.jpeg',
        'DOC Peage': '',
        'DOC Avion Train': '',
        'DOC Taxi Uber': '',
        'DOC Hotel': '',
        'DOC Petit Dejeuner': '',
        'DOC Repas midi': '',
        'DOC Repas soir': '',
        'DOC Parking': '',
        'DOC Autres Transports en commun': '',
        'DOC Tunnel': '',
        url: `https://app.joonca.com/expenseReports/rAaIriIgL/view`
      },
      {
        Session: '585885',
        'Votre nom ?': 'VINCENT Pierre',
        Date: '2024-10-22T16:04:06.023Z',
        Magasin: 'CARREFOUR SUPPLY CHAIN - ST GERMAIN LES ARPAJON',
        Statut: 'Refus\u00e9',
        'Total Frais': 143,
        Itineraire: 'Paris - Rouen',
        Kilometres: 239,
        'ETAPE DE FORMATION CONCERNEE': 'SUPPLY CHAIN',
        'MONTANT Location de voiture': 0,
        'MONTANT Carburant': 0,
        'MONTANT IK': 0,
        'MONTANT Peage': 0,
        'MONTANT Avion': 0,
        'MONTANT Train': 0,
        'MONTANT Taxi Uber': 0,
        'MONTANT Hotel': 98,
        'MONTANT Petit-Dejeuner': 0,
        'MONTANT Repas midi': 45,
        'MONTANT Repas soir': 0,
        'MONTANT Parking': 0,
        'MONTANT Autres Transports en commun': 0,
        'MONTANT Tunnel': 0,
        'DOC Mappy': '',
        'DOC Location de voiture': '',
        'DOC Carburant': '',
        'DOC Peage': '',
        'DOC Avion Train': '',
        'DOC Taxi Uber': '',
        'DOC Hotel': '',
        'DOC Petit Dejeuner': '',
        'DOC Repas midi':
          'http://localhost:3000/storage/files/contents/protected/63372169f6d14d8211e1974d/.tmp/expensereports/97c250e1b999c779592c59062494dc67/expenseitems/undefined-page1.jpeg',
        'DOC Repas soir': '',
        'DOC Parking': '',
        'DOC Autres Transports en commun': '',
        'DOC Tunnel': '',
        url: `https://app.joonca.com/expenseReports/T0hEsLTeN/view`
      }
    ];
    res.json(fixture);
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
