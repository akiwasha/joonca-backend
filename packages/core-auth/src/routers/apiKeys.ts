import {requireAdminUser} from '@joonca/utils-auth';
import {Request, Router as createRouter} from 'express';
import createResource from '@mongozest/resource';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import defaultPlugins from './plugins/defaultPlugins';

const router = createRouter();
export default router;

router.post(
  '/apiKeys',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {userId, key} = req.body;
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const user = await User.findById(userId);
    if (!user) {
      throw createError(404, 'User not found');
    }
    const ApiKey = db.model('ApiKey');
    const response = await ApiKey.createKey(userId, key);
    res.json(response);
  })
);

router.patch(
  '/apiKeys/regenerate/:userId',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {userId} = req.params;
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const user = await User.findById(userId);
    if (!user) {
      throw createError(404, 'User not found');
    }
    const ApiKey = db.model('ApiKey');
    const response = await ApiKey.regenerateKey(userId);
    res.json(response);
  })
);

router.delete(
  '/apiKeys/:userId',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {userId} = req.params;
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const user = await User.findById(userId);
    if (!user) {
      throw createError(404, 'User not found');
    }
    const ApiKey = db.model('ApiKey');
    const response = await ApiKey.deleteKey(userId);
    res.json(response);
  })
);

createResource('ApiKey', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins,
  paths: ['/apiKeys']
}).build();
