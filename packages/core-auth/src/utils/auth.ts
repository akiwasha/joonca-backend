import createError from 'http-errors';
import {memoize, isMatch} from 'lodash';
// @types
import {Request, Response, NextFunction} from 'express';

export const requireAuthentication = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.isAuthenticated()) {
    next(createError(401));
    return;
  }
  next();
};

export const requireUser = memoize((filter) => (req: Request, res: Response, next: NextFunction): void => {
  if (!req.isAuthenticated()) {
    next(createError(401));
    return;
  }
  if (!isMatch(req.user, filter)) {
    next(createError(401));
    return;
  }
  next();
});