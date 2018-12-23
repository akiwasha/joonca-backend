import createError from 'http-errors';
import {memoize, isMatch} from 'lodash';
import {BYPASS_AUTH_CHECKS} from './config/env';
import {Request, Response, NextFunction} from 'express';
import log from '@joonca/utils-logger';

export const requireAuthentication = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.isAuthenticated()) {
    next(createError(401));
    return;
  }
  next();
};

export const requireUser = memoize(filter => (req: Request, res: Response, next: NextFunction): void => {
  if (BYPASS_AUTH_CHECKS || req.bypassAuth) {
    next();
    return;
  }
  if (!req.isAuthenticated()) {
    const method = req.url !== '/me' ? 'warn' : 'info';
    log[method](`User is requesting url="${req.url}" without a valid auth!`);
    next(createError(401));
    return;
  }
  if (filter && !isMatch(req.user, filter)) {
    d(req.url, req.user, filter);
    log.warn(`User with _id="${req.user._id}" is requesting url="${req.url}" with a non-matching auth!`);
    next(createError(401));
    return;
  }
  next();
});
