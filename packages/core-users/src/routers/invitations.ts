import {
  populateUserClient,
  populateUserWorker,
  requireAdminUser,
  requireClientUser,
  requireWorkerUser
} from '@joonca/utils-auth';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';

const router = createRouter();
export default router;

// Worker API
router.get(
  '/worker/invitations',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invitation = db.model('Invitation');
    const {_id: userId} = req.user!;
    const invitations = await Invitation.find({user: userId});
    res.json(invitations);
  })
);

router.post(
  '/worker/invitations/:_sid/accept',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invitation = db.model('Invitation');
    const {_sid} = req.params;
    const result = await Invitation.workerAcceptsInvitation(_sid, req.user);
    res.json(result);
  })
);

router.post(
  '/worker/invitations/:_sid/decline',
  requireWorkerUser,
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invitation = db.model('Invitation');
    const {_sid} = req.params;
    const result = await Invitation.workerDeclinesInvitation(_sid, req.user);
    res.json(result);
  })
);

// router.post(
//   '/worker/invitations/:_sid/archive',
//   requireWorkerUser,
//   populateUserWorker({_id: 1}),
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const Invitation = db.model('Invitation');
//     const {_sid} = req.params;
//     const result = await Invitation.workerArchivesInvitation(_sid, req.user);
//     res.json(result);
//   })
// );

//Client API
router.get(
  '/client/invitations',
  requireClientUser,
  populateUserClient({organization: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invitation = db.model('Invitation');
    //@ts-expect-error
    const organizationId = req?.user?.client?.organization;
    const invitations = await Invitation.find({organization: organizationId});
    res.json(invitations);
  })
);

// Admin API
router.delete(
  '/invitations/:_sid',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Invitation = db.model('Invitation');
    const {_sid} = req.params;
    const result = await Invitation.deleteOne({_sid});
    res.json(result);
  })
);
