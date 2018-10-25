import {Router as createRouter} from 'express';
import assert from 'assert';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';

// @types
import {Request, Response, NextFunction} from 'express';

const router = createRouter();
export default router;

const requireUser = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    throw createError(401);
  }
  next();
};

router.param('worker', (req, res, next, id) => {
  if (!id.match(/^[a-zA-Z0-9]{24}$/)) {
    throw createError(400, 'Invalid worker id');
  }
  next();
});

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
