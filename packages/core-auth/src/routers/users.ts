import {requireAnyUser, requireAdminUser} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import defaultPlugins from './plugins/defaultPlugins';
import createError from 'http-errors';

const router = createRouter();
export default router;

router.get(
  '/users/me',
  requireAnyUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const user = await User.findOne(req.user!._id, {projection: {password: 0, verificationAttempts: 0, isBlocked: 0}});
    res.json(user);
  })
);

router.get(
  '/users/delete',
  requireAnyUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const response = await User.deleteUser(req.user!._id);
    res.json(response);
  })
);

router.post(
  '/users/confirmDelete',
  requireAnyUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {verificationCode} = req.body;
    const userDeletionResult = await User.confirmDeleteUser(req.user!._id, verificationCode);
    res.json(userDeletionResult);
  })
);

// user fills the account deletion form through Joonca's website
router.post(
  '/users/request-account-deletion',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {email} = req.body;
    if (!email) {
      throw createError(400, 'Email is required');
    }
    await User.deleteUserByEmail(email);
    res.json({ok: 1});
  })
);

router.get(
  '/users/delete-account',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const token = req.query.token;
    const User = db.model('User');
    try {
      await User.confirmDeleteUserByEmail(token);
      res.redirect('https://joonca.com/accountdeletionresult?success=true');
    } catch (error) {
      if (
        error instanceof createError.HttpError &&
        error.status === 400 &&
        error.message === 'Account already deleted'
      ) {
        res.redirect('https://joonca.com/accountdeletionresult?error=accountalreadydeleted');
        return;
      }
      res.redirect('https://joonca.com/accountdeletionresult?success=false');
    }
  })
);

createResource('User', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
