import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';

// @types
import {Request, Response, NextFunction} from 'express';

const requireUser = (req: Request, res: Response, next: NextFunction) => {
  d({user: req.user});
  if (!req.user) {
    throw createError(401);
  }
  next();
};

const router = createRouter();
export default router;

router.get(
  '/me',
  requireUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const authUser = await User.findOne(req.user._id, {projection: {_id: 1, username: 1}});
    res.json(authUser);
  })
);

router.get(
  '/users',
  requireUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const users = await User.find();
    res.json(users);
  })
);
