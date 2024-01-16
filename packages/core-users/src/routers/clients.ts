import {requireClientUser, populateUserClient, requireAdminUser} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {defaultPlugins} from './plugins';
import log, {chalkString} from '@joonca/utils-logger';
import {sendEmail} from '@joonca/utils-comms';

const router = createRouter();
export default router;

// Client API

router.get(
  '/clients/me',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Client = db.model('Client');
    const clientProfile = await Client.getProfile(req.user!._id, req.user!.client!._id, req.query);
    res.json(clientProfile);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user!.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);

router.patch(
  '/clients/me',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Client = db.model('Client');
    const updatedClient = await Client.updateProfile(req.body, req.user!._id, req.user!.client!._id);
    res.json(updatedClient);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user!.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);

router.get(
  '/clients/me/organization',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Organization = db.model('Organization');
    const organization = await Organization.findOne({_id: req.user.client.organization}, {});
    if (!organization) {
      throw createError(404);
    }
    res.json(organization);
  })
);

router.patch(
  '/clients/me/organization',
  requireClientUser,
  populateUserClient({_id: 1, organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Organization = db.model('Organization');
    const organization = await Organization.findOne({_id: req.user.client.organization}, {});
    if (!organization) {
      throw createError(404);
    }
    const User = db.model('User');
    const updateResult = await User.updateOrganization(req.body, organization._id, req.user!._id);
    res.json(updateResult);
  })
);

router.post(
  '/clients/me/requestHelp',
  requireClientUser,
  populateUserClient({}),
  asyncHandler(async (req, res) => {
    const {_sid, username, email} = req.user!;
    const {category, content, ...otherProps} = req.body;
    log.info(`Sending an help request from email=${chalkString(email)}`);
    await sendEmail({
      from: {name: 'Joonca', email: 'help@joonca.com'},
      subject: "Demande d'aide sur Joonca",
      text: [
        "Un client demande de l'aide!",
        `- Utilisateur: ${username} (${_sid})`,
        `- Email: ${email}`,
        `- Catégorie: ${category}`,
        `${content}`,
        Object.keys(otherProps).length > 0 ? ` ${JSON.stringify(otherProps)}` : ''
      ].join('\n\n')
    });
    res.json({ok: 1});
  })
);

router.post(
  '/clients/legalEntity',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const siretDetails = await User.getLegalEntityDetails(req.body.siren);
    res.json(siretDetails);
  })
);

router.get(
  '/clients/customers',
  requireClientUser,
  populateUserClient({organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Customer = db.model('Customer');
    const customers = await Customer.find({organization: req.user.client.organization}, {});
    res.json(customers);
  })
);

router.get(
  '/clients/customers/:_sid',
  requireClientUser,
  populateUserClient({organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Customer = db.model('Customer');
    const customer = await Customer.findOne({_sid: req.params._sid, organization: req.user.client.organization}, {});
    res.json(customer);
  })
);

router.post(
  '/clients/customers',
  requireClientUser,
  populateUserClient({organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {name, address} = req.body;
    if (!name || !address) {
      throw createError(400);
    }
    const Customer = db.model('Customer');
    const newCustomer = await Customer.insertOne({name, address, organization: req.user.client.organization});
    res.json(newCustomer);
  })
);

router.patch(
  '/clients/customers/:_sid',
  requireClientUser,
  populateUserClient({organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {_sid} = req.params;
    const {name, address} = req.body;
    if (!_sid || !name || !address) {
      throw createError(400);
    }
    const Customer = db.model('Customer');
    const updatedCustomer = await Customer.updateOne({_sid}, {$set: {name, address}});
    res.json(updatedCustomer);
  })
);

router.delete(
  '/clients/customers/:_sid',
  requireClientUser,
  populateUserClient({organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const {_sid} = req.params;
    if (!_sid) {
      throw createError(400);
    }
    const Customer = db.model('Customer');
    const updatedCustomer = await Customer.deleteOne({_sid});
    res.json(updatedCustomer);
  })
);

// Admin API

createResource('Client', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();

createResource('Customer', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();

/*
router.patch(
  '/workers/me',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const updatedWorker = await Worker.updateWorker(req.body, req.user._id, req.user.worker._id);
    res.json(updatedWorker);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);
*/

// router.get(
//   '/clients/me/avatar',
//   requireAdminUser,
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const Worker = db.model('Worker');
//     const {_sid: invoiceSid} = req.params;
//     const worker = await Worker.findOne({_sid: invoiceSid}, {projection: {user: 1}, population: {user: {avatar: 1}}});
//     if (!has(worker, 'user.avatar')) {
//       throw createError(404);
//     }
//     if (req.hostname !== 'localhost') {
//       res.redirect(303, `${req.hostname.replace('api', 'storage')}/files/contents/${worker.user.avatar}`);
//       return;
//     }
//     res.redirect(303, `/storage/files/contents/${worker.user.avatar}`);
//     return;
//   })
// );
