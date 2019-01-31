import {Request, Response, NextFunction} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';

import passport from 'passport';
import {promisify} from 'util';
import log from '@joonca/utils-logger';

const authenticateApiKeyAsync = promisify(passport.authenticate('api-key', {session: false}));
// const authenticateDeviceAsync = promisify(passport.authenticate('device', {session: true}));

const API_KEY_REGEXP = /^ApiKey (.+)$/;

export default async (req: Request, res: Response, next: NextFunction) => {
  const {authorization} = req.headers;
  if (!authorization) {
    next();
    return;
  }
  if (API_KEY_REGEXP.test(authorization)) {
    try {
      await authenticateApiKeyAsync(req, res);
      const {user} = req;
      log.info(`Successful login attempt with ApiKey for user="${user._id}" (username="${user.username}")`);
      next();
    } catch (err) {
      log.warn(`Failed login attempt with ApiKey header="${authorization}"`);
      next(err);
    }
  }
  next();
};
