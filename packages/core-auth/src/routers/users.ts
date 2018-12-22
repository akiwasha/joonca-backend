import {Router as createRouter} from 'express';
import assert from 'assert';
import {pick} from 'lodash';
import asyncHandler from 'express-async-handler';
import {requireUser} from '@joonca/utils-auth';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';
import createResource from '@mongozest/express-resource';
import defaultPlugins from './plugins/defaultPlugins';

// @types
import {Request, Response, NextFunction} from 'express';

const router = createRouter();
export default router;

router.get(
  '/users/me',
  requireUser({role: 'admin', isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const authUser = await User.findOne(req.user._id, {projection: {password: 0}});
    res.json(authUser);
  })
);

createResource('User', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins
}).build();
