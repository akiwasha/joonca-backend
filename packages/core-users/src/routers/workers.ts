import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';

const router = createRouter();
export default router;

const requireUser = (req, res, next) => {
  if (!req.user) {
    throw createError(401);
  }
  next();
};

router.param('worker', (req, res, next, id) => {
  if (!id.match(/^[a-zA-Z0-9]{24}$/)) {
    throw createError(400, 'Invalid device id');
  }
  next();
});

router.post(
  '/workers/signUp',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    // const User = db.model('User');
    const User = db.model('User');
    const createdUser = await User.signUp(req.body, 'worker');
    res.json(createdUser);
  })
);

router.post(
  '/workers/confirmSignUp',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {_id, validationCode} = req.body;
    const createdUser = await User.confirmSignUp(new ObjectId(_id), Number(validationCode));
    res.json(createdUser);
  })
);

router.post(
  '/workers/createProfile',
  requireUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const createdWorker = await Worker.createProfile(req.body, req.user._id);
    res.json(createdWorker);
  })
);
