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
    res.json(req.user);
  })
);

createResource('User', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
