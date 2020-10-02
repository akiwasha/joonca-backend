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
import {Router as createRouter, Router} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {WORKER_INVOICE_POPULATION, WORKER_INVOICE_PROJECTION} from 'src/config/api';
import templates from 'src/templates';
import defaultPlugins from './plugins/defaultPlugins';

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
    // const invoices = await Invoice.aggregate([
    //   {
    //     $match: {worker: workerId, isArchivedByWorker: false}
    //   },
    //   {$sort: {createdAt: -1}},
    //   {
    //     $lookup: {
    //       from: 'missions',
    //       localField: 'mission',
    //       foreignField: '_id',
    //       as: 'missions'
    //     }
    //   },
    //   {
    //     $lookup: {
    //       from: 'positions',
    //       localField: 'position',
    //       foreignField: '_id',
    //       as: 'positions'
    //     }
    //   },
    //   {
    //     $lookup: {
    //       from: 'organizations',
    //       localField: 'organization',
    //       foreignField: '_id',
    //       as: 'organizations'
    //     }
    //   },
    //   {
    //     $addFields: {
    //       mission: {$arrayElemAt: ['$missions', 0]},
    //       position: {$arrayElemAt: ['$positions', 0]},
    //       organization: {$arrayElemAt: ['$organizations', 0]}
    //     }
    //   },
    //   {
    //     $project: {
    //       ...WORKER_APPLICATIONS_PROJECTION,
    //       // mission: WORKER_MISSIONS_PROJECTION,
    //       mission: 1,
    //       position: WORKER_POSITIONS_PROJECTION,
    //       organization: WORKER_ORGANIZATIONS_PROJECTION
    //     }
    //   },
    //   {
    //     $project: {
    //       ...WORKER_APPLICATIONS_PROJECTION,
    //       mission: {$mergeObjects: ['$mission', {position: '$position'}, , {organization: '$organization'}]},
    //       position: WORKER_POSITIONS_PROJECTION,
    //       organization: WORKER_ORGANIZATIONS_PROJECTION
    //     }
    //   }
    // ]);
    // invoices.forEach(application => {
    //   const {salary} = application.mission;
    //   if (salary instanceof Decimal128) {
    //     application.mission.salary = parseInt(salary.toString(), 10);
    //   }
    // });
    res.json(invoices);
  })
);

// Client resource

createResource('Invoice', {
  router,
  middleware: compose([requireClientUser, populateUserClient({}), scopeToClientOrganization]),
  plugins: defaultPlugins,
  paths: ['/client/invoices', '/client/missions/:mission/invoices']
}).build();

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
