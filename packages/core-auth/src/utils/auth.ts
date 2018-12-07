import createError from 'http-errors';
import {memoize, isMatch} from 'lodash';
import {BYPASS_AUTH_CHECKS} from './../config/env';
import {Resource} from '@mongozest/express-resource';
// @types
import {Request, Response, NextFunction} from 'express';

export const requireAuthentication = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.isAuthenticated()) {
    next(createError(401));
    return;
  }
  next();
};

export const requireUser = memoize(filter => (req: Request, res: Response, next: NextFunction): void => {
  if (BYPASS_AUTH_CHECKS) {
    next();
    return;
  }
  if (!req.isAuthenticated()) {
    d('requireUser -> no auth :(');
    next(createError(401));
    return;
  }
  if (filter && !isMatch(req.user, filter)) {
    d('requireUser -> no match :(', req.user, filter);
    next(createError(401));
    return;
  }
  next();
});
