import {requireAnyUser, requireAdminUser} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import defaultPlugins from './plugins/defaultPlugins';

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

createResource('User', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
