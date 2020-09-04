import {requireClientUser, populateUserClient} from '@joonca/utils-auth';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
// import {ObjectId} from '@mongozest/core';

const router = createRouter();
export default router;

router.get(
  '/clients/me',
  requireClientUser,
  populateUserClient({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Client = db.model('Client');
    const clientProfile = await Client.getProfile(req.user._id, req.user.client._id, req.query);
    res.json(clientProfile);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user.worker}`);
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
    const Worker = db.model('Worker');
    const updatedWorker = await Worker.updateWorker(req.body, req.user._id, req.user.worker._id);
    res.json(updatedWorker);
    // req.url = req.url.replace('/workers/me', `/workers/${req.user.worker}`);
    // req.bypassAuth = true; // @TODO $or auth rules
    // next('route');
  })
);

router.get(
  '/clients/me/organization',
  requireClientUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Organization = db.model('Organization');
    const organization = await Organization.findOne({ownedBy: req.user!._id}, {});
    if (!organization) {
      throw createError(404);
    }
    res.json(organization);
  })
);

router.patch(
  '/clients/me/organization',
  requireClientUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Organization = db.model('Organization');
    const organization = await Organization.findOne({ownedBy: req.user!._id}, {projection: {_id: 1}});
    if (!organization) {
      throw createError(404);
    }
    const User = db.model('User');
    const updateResult = await User.updateOrganization(req.body, organization._id, req.user!._id);
    res.json(updateResult);
  })
);

/*
router.patch(
  '/workers/me',
  requireUser({role: 'worker', isBlocked: false}),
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
