import {Router as createRouter} from 'express';
import assert from 'assert';
import {pick} from 'lodash';
import asyncHandler from 'express-async-handler';
import {requireUser} from '@joonca/core-auth';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';

// @types
import {Request, Response, NextFunction} from 'express';

const router = createRouter();
export default router;

router.get(
  '/me',
  requireUser({role: 'admin'}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const authUser = await User.findOne(req.user._id, {projection: {_id: 1, username: 1}});
    res.json(authUser);
  })
);

// mongozest-express-resource

router.get(
  '/users',
  requireUser({role: 'admin'}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const users = await User.find();
    res.json(users);
  })
);

router.param('sid', (req, res, next, id) => {
  if (!id.match(/^[a-zA-Z0-9]{7,14}$/)) {
    next(createError(400, 'Invalid shortId'));
    return;
  }
  next();
});

router.get(
  '/users/:sid',
  requireUser({role: 'admin'}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const user = await User.findBySid(req.params.sid);
    if (!user) {
      throw createError(404);
    }
    res.json(user);
  })
);


router.patch(
  '/users/:sid',
  requireUser({role: 'admin'}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {_sid, ...payload} = req.body
    const {result, matchedCount} = await User.updateOne({_sid: req.params.sid}, {$set: payload});
    // const {result, modifiedCount, matchedCount, upsertedId, upsertedCount} = response;
    if (!matchedCount) {
      throw createError(404);
    }
    res.json(pick(result, ['n', 'nModified', 'ok']));
  })
);

router.post(
  '/users',
  requireUser({role: 'admin'}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {result, ops, insertedCount, insertedId} = await User.insertOne(req.body);
    res.json({result, ops, insertedCount, insertedId});
  })
);
