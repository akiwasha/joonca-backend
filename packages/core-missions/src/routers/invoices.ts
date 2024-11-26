import {
  populateUserClient,
  populateUserWorker,
  requireAdminUser,
  requireClientUser,
  requireWorkerUser
} from '@joonca/utils-auth';
import {mjml} from '@joonca/utils-comms';
import createResource from '@mongozest/resource';
import {compose} from 'compose-middleware';
import {Router as createRouter, Router} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {WORKER_INVOICE_POPULATION, WORKER_INVOICE_PROJECTION} from 'src/config/api';
import templates from 'src/templates';
import {clientOrganizationPlugin, defaultPlugins} from './plugins';
import {parse} from 'url';
import {storageClient} from 'src/api/storage';
import {wardenQueue} from '@joonca/service-warden';

const router: Router = createRouter();
export default router;

router.get(
  '/invoices/:_sid/view',
  requireAdminUser, // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {_sid: invoiceSid} = req.params;
    const invoice = await Invoice.findOne({_sid: invoiceSid});
    if (!invoice) {
      throw createError(404);
    }
    const locals = {...invoice.data, invoice};
    // d({locals});
    const templateOutput = templates.invoice(locals);
    const html = await mjml(templateOutput).html;
    res.send(html);
  })
);

router.get(
  '/worker/invoices',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {_id: workerId} = req.user.worker;
    const invoices = await Invoice.find(
      {worker: workerId, isDraft: false},
      {projection: WORKER_INVOICE_PROJECTION, population: WORKER_INVOICE_POPULATION}
    );
    res.json(invoices);
  })
);

router.get(
  '/worker/invoices/:_sid',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {_sid} = req.params;
    const result = await Invoice.findOne(
      {_sid, user: req.user._id},
      {projection: WORKER_INVOICE_PROJECTION, population: WORKER_INVOICE_POPULATION}
    );
    if (!result) {
      throw createError(404);
    }
    res.json(result);
  })
);

router.get('/drop-index', async (req, res) => {
  const {mongo: db} = req.app.locals;
  const Invoice = db.model('Invoice');
  try {
    await Invoice.collection.dropIndex('mission_worker');
    res.send('Index dropped.');
  } catch (error) {
    console.error('Error dropping index:', error);
    res.status(500).send('Error dropping index.');
  }
});

// Client resource
router.delete(
  '/client/invoices/:_sid',
  compose([requireClientUser, populateUserClient({})]),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {_sid: invoiceSid} = req.params;
    const {organization: organizationId} = req.user!.client;
    const result = await Invoice.deleteOne({_sid: invoiceSid, organization: organizationId});
    if (!result) {
      throw createError(404);
    }
    res.json(result);
  })
);

createResource('Invoice', {
  router,
  middleware: compose([requireClientUser, populateUserClient({})]),
  plugins: [...defaultPlugins, clientOrganizationPlugin],
  paths: ['/client/invoices', '/client/missions/:mission/invoices']
}).build();

router.get(
  '/client/invoices/:_sid/view',
  compose([requireClientUser, populateUserClient({})]), // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {_sid: invoiceSid} = req.params;
    const {organization: organizationId} = req.user.client;
    const invoice = await Invoice.findOne({_sid: invoiceSid, organization: organizationId});
    if (!invoice) {
      throw createError(404);
    }
    const locals = {...invoice.data, invoice};
    // d({locals});
    const templateOutput = templates.invoice(locals);
    const html = await mjml(templateOutput).html;
    res.send(html);
  })
);

router.get(
  '/client/invoices/:_sid/download',
  compose([requireClientUser, populateUserClient({})]), // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {_sid: invoiceSid} = req.params;
    const {organization: organizationId} = req.user.client;
    const invoice = await Invoice.findOne({_sid: invoiceSid, organization: organizationId});
    if (!invoice) {
      throw createError(404);
    }
    const {number, amount} = invoice;
    const parsed = parse(invoice.file);
    const stream = await storageClient.stream(`files/contents/${parsed.pathname}`);
    const filename = `${number.slice(0, 6)} - ${number.slice(6)} - ${amount}€.pdf`;
    res.header('content-type', 'application/pdf');
    res.header(
      'content-disposition',
      `attachment; filename="${encodeURIComponent(filename)}"; filename*=UTF-8''${encodeURIComponent(filename)}`
    );
    stream.pipe(res);
  })
);

router.post(
  '/client/invoices/:_sid/confirm',
  compose([requireClientUser, populateUserClient({})]),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {_sid: invoiceSid} = req.params;
    const invoice = await Invoice.updateOne(
      {_sid: invoiceSid},
      {$set: {status: 'payable', updatedBy: req.user._id, statusRole: 'client'}}
    );

    if (!invoice) {
      throw createError(404, 'Invoice not found');
    }
    res.json({ok: 1});
  })
);

router.post(
  '/client/invoices/editor',
  compose([requireClientUser, populateUserClient({})]),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {ops} = await Invoice.create(req.user);
    // const invoice = await Invoice.insertOne({organization: organizationId, user: req.user!._id, isManuallyEdited: true});
    // res.json({organizationId, user: req.user});
    res.json(ops[0]);
  })
);

// Admin resource

createResource('Invoice', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: ['/invoices', '/missions/:mission/invoices', '/workers/:worker/invoices'],
  params: {
    mission: async (_sid: string, model) => {
      const missionId = await model.otherModel('Mission').lazyIdFromSid(_sid);
      if (!missionId) {
        throw createError(404);
      }
      return {mission: missionId};
    },
    worker: async (_sid: string, model) => {
      const workerId = await model.otherModel('Worker').lazyIdFromSid(_sid);
      if (!workerId) {
        throw createError(404);
      }
      return {worker: workerId};
    }
  }
}).build();

// router.get(
//   '/invoices_debug',
//   // requireAdminUser,
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const Invoice = db.model('Invoice');
//     const {_sid: workerSid} = req.params;
//     const invoices = await Invoice.findMany({}, {population: {worker: 1, mission: 1, user: 1}});
//     const invoicesByWorker = groupBy(invoices, (v) => `${v.worker._sid}.${v.user.firstName}_${v.user.lastName}`);
//     const results = Object.keys(invoicesByWorker).reduce((soFar, key) => {
//       const value = invoicesByWorker[key];
//       soFar[key] = groupBy(value, (v) => {
//         const {internalReference} = v.mission;
//         return internalReference.split('/')[0];
//       });
//       for (const key2 in soFar[key]) {
//         soFar[key][key2] = groupBy(soFar[key][key2], (v) => {
//           const {internalReference} = v.mission;
//           return internalReference.split('/')[1];
//         });
//         if (Object.keys(soFar[key][key2]).length <= 1) {
//           delete soFar[key][key2];
//           continue;
//         }

//         for (const key3 in soFar[key][key2]) {
//           soFar[key][key2][key3] = soFar[key][key2][key3].map((value) => pick(value, '_sid', 'number', 'amount'));
//         }
//       }
//       return soFar;
//     }, {});
//     res.json(results);
//   })
// );

router.get(
  '/invoices/:_sid/debugPdfWorker',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {_sid: invoiceSid} = req.params;
    const invoice = await Invoice.findOne({_sid: invoiceSid});
    if (!invoice) {
      throw createError(404);
    }
    await wardenQueue.add('generateInvoicePdf', {invoiceSid});
    res.send({ok: 1});
  })
);

router.post(
  '/invoices/:_timesheetSid/manualCreateInvoiceFromTimesheet',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {customNumber} = req.body;
    const Timesheet = db.model('Timesheet');
    const {timesheetSid} = req.params;
    const timesheet = await Timesheet.findOne({_sid: timesheetSid});
    if (!timesheet) {
      throw createError(404);
    }
    await wardenQueue.add('createInvoiceFromTimesheet', {timesheetSid, customNumber});
    res.send({ok: 1});
  })
);

router.get(
  '/invoices/:_sid/download',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invoice = db.model('Invoice');
    const {_sid: invoiceSid} = req.params;
    const invoice = await Invoice.findOne({_sid: invoiceSid});
    if (!invoice) {
      throw createError(404);
    }
    const {number, amount} = invoice;
    const parsed = parse(invoice.file);
    const stream = await storageClient.stream(`files/contents/${parsed.pathname}`);
    const filename = `${number.slice(0, 6)} - ${number.slice(6)} - ${amount}€.pdf`;
    res.header('content-type', 'application/pdf');
    res.header(
      'content-disposition',
      `attachment; filename="${encodeURIComponent(filename)}"; filename*=UTF-8''${encodeURIComponent(filename)}`
    );
    stream.pipe(res);
  })
);
