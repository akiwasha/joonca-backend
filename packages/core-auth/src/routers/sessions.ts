// @docs https://github.com/expressjs/multer

import {Router as createRouter, Request, Response, NextFunction} from 'express';
import passport from 'passport';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';
import {promisify} from 'util';

import log from '@joonca/utils-logger';
// import log from './../utils/logger';

const authenticateLocalAsync = promisify(passport.authenticate('local', {session: true}));

const router = createRouter();
export default router;

const handleLogInSuccess = async (user, req: Request, res: Response, next: NextFunction) => {
  // generate jwt
  res.json(req.user);
};

const handleLogInError = async (err: Error, req: Request, res: Response, next: NextFunction) => {
  const remoteAddress = req.ip;
  const {userAgent = 'n/a'} = req.headers;
  const {username = 'n/a'} = req.body;
  log.warn(
    `Failed login attempt with username="${username}" from ip="${remoteAddress}", userAgent="${userAgent}", got error="${err.toString()}".`
  );
  next(err);
};

// @TODO https://github.com/AdamPflug/express-brute

router.post(
  '/login',
  asyncHandler(async (req, res, next) => {
    try {
      const user = await authenticateLocalAsync(req, res);
      await handleLogInSuccess(user, req, res, next);
    } catch (err) {
      await handleLogInError(err, req, res, next);
    }
  })
);
