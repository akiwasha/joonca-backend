import {STORAGE_ROOT_PATH} from '@joonca/core-files/src/config/env';
import {
  populateUserClient,
  populateUserWorker,
  requireAdminUser,
  requireClientUser,
  requireWorkerUser,
  scopeToClientOrganization
} from '@joonca/utils-auth';
import {mjml} from '@joonca/utils-comms';
import createResource from '@mongozest/resource';
import {compose} from 'compose-middleware';
import {assert} from 'console';
import {Router as createRouter, Router} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {WORKER_INVOICE_POPULATION, WORKER_INVOICE_PROJECTION} from 'src/config/api';
import templates from 'src/templates';
import {clientOrganizationPlugin, defaultPlugins} from './plugins';
import {parse} from 'url';
import {JOONCA_STORAGE_ENDPOINT} from 'src/config/env';
import {storageClient} from 'src/api/storage';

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

// Client resource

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
