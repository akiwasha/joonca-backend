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
import {WORKER_ORDERFORM_POPULATION, WORKER_ORDERFORM_PROJECTION} from 'src/config/api';
import templates from 'src/templates';
import {clientOrganizationPlugin, defaultPlugins} from './plugins';
import {parse} from 'url';
import {storageClient} from 'src/api/storage';
import {wardenQueue} from '@joonca/service-warden';

const router: Router = createRouter();
export default router;

router.get(
  '/orderForms/:_sid/view',
  requireAdminUser, // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const OrderForm = db.model('OrderForm');
    const {_sid: orderFormSid} = req.params;
    const orderForm = await OrderForm.findOne({_sid: orderFormSid});
    if (!orderForm) {
      throw createError(404);
    }
    const locals = {...orderForm.data, orderForm};
    // d({locals});
    const templateOutput = templates.orderForm(locals);
    const html = await mjml(templateOutput).html;
    res.send(html);
  })
);

router.get(
  '/worker/orderForms',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const OrderForm = db.model('OrderForm');
    const {_id: workerId} = req.user.worker;
    const orderForms = await OrderForm.find(
      {worker: workerId, isDraft: false},
      {projection: WORKER_ORDERFORM_PROJECTION, population: WORKER_ORDERFORM_POPULATION}
    );
    res.json(orderForms);
  })
);

router.get(
  '/worker/orderForms/:_sid',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const OrderForm = db.model('OrderForm');
    const {_sid} = req.params;
    const result = await OrderForm.findOne(
      {_sid, user: req.user._id},
      {projection: WORKER_ORDERFORM_PROJECTION, population: WORKER_ORDERFORM_POPULATION}
    );
    if (!result) {
      throw createError(404);
    }
    res.json(result);
  })
);

// Client resource

createResource('OrderForm', {
  router,
  middleware: compose([requireClientUser, populateUserClient({})]),
  plugins: [...defaultPlugins, clientOrganizationPlugin],
  paths: ['/client/orderForms', '/client/missions/:mission/orderForms']
}).build();

router.get(
  '/client/orderForms/:_sid/view',
  compose([requireClientUser, populateUserClient({})]), // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const OrderForm = db.model('OrderForm');
    const {_sid: orderFormSid} = req.params;
    const {organization: organizationId} = req.user.client;
    const orderForm = await OrderForm.findOne({_sid: orderFormSid, organization: organizationId});
    if (!orderForm) {
      throw createError(404);
    }
    const locals = {...orderForm.data, orderForm};
    // d({locals});
    const templateOutput = templates.orderForm(locals);
    const html = await mjml(templateOutput).html;
    res.send(html);
  })
);

router.get(
  '/client/orderForms/:_sid/download',
  compose([requireClientUser, populateUserClient({})]), // @NOTE client API
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const OrderForm = db.model('OrderForm');
    const {_sid: orderFormSid} = req.params;
    const {organization: organizationId} = req.user.client;
    const orderForm = await OrderForm.findOne({_sid: orderFormSid, organization: organizationId});
    if (!orderForm) {
      throw createError(404);
    }
    const {number, amount} = orderForm;
    const parsed = parse(orderForm.file);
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

createResource('OrderForm', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: ['/orderForms', '/missions/:mission/orderForms', '/workers/:worker/orderForms'],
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
  '/orderForms/:_sid/debugPdfWorker',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const OrderForm = db.model('OrderForm');
    const {_sid: orderFormSid} = req.params;
    const orderForm = await OrderForm.findOne({_sid: orderFormSid});
    if (!orderForm) {
      throw createError(404);
    }
    await wardenQueue.add('generateOrderFormPdf', {orderFormSid});
    res.send({ok: 1});
  })
);

router.get(
  '/orderForms/:_sid/debugCreateOrderFormFromEnrollmentSid',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Enrollment = db.model('Enrollment');
    const {_sid: enrollmentSid} = req.params;
    const enrollment = await Enrollment.findOne({_sid: enrollmentSid});
    if (!enrollment) {
      throw createError(404);
    }
    await wardenQueue.add('createOrderFormFromEnrollment', {enrollmentSid});
    res.send({ok: 1});
  })
);

router.get(
  '/orderForms/:_sid/download',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const OrderForm = db.model('OrderForm');
    const {_sid: orderFormSid} = req.params;
    const orderForm = await OrderForm.findOne({_sid: orderFormSid});
    if (!orderForm) {
      throw createError(404);
    }
    const {number, amount} = orderForm;
    const parsed = parse(orderForm.file);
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
