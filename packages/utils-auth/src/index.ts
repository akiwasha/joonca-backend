/* eslint-disable @typescript-eslint/no-non-null-assertion */
import log from '@joonca/utils-logger';
import assert from 'assert';
import {NextFunction, Request, RequestHandler, Response} from 'express';
import createError from 'http-errors';
import {isMatch, memoize} from 'lodash';
import {BYPASS_AUTH_CHECKS} from './config/env';
import {ObjectId} from 'mongodb';

type UnknownObject = Record<string, unknown>;

export const requireAuthentication: RequestHandler = (req, _res, next): void => {
  if (!req.isAuthenticated()) {
    next(createError(401));
    return;
  }
  next();
};

export const requireUser = memoize(
  (filter: UnknownObject): RequestHandler => (req: Request, _res: Response, next: NextFunction): void => {
    if (BYPASS_AUTH_CHECKS || req.bypassAuth) {
      next();
      return;
    }
    if (!req.user || !req.isAuthenticated()) {
      const method = req.url !== '/me' ? 'warn' : 'info';
      log[method](`User is requesting url="${req.url}" without a valid auth!`);
      next(createError(401));
      return;
    }
    if (req.user.passwordExpiresAt && req.user.passwordExpiresAt.getTime() < Date.now()) {
      if (req.url !== '/new-password') {
        next(createError(403, 'Password expired'));
        return;
      }
    }
    if (filter && !isMatch(req.user, filter)) {
      log.warn(`User with _id="${req.user._id}" is requesting url="${req.url}" with a non-matching auth!`);
      log.trace(JSON.stringify({user: req.user, filter}));
      next(createError(401));
      return;
    }
    next();
  }
);

export const requireAnyUser = requireUser({isBlocked: false});
export const requireAdminUser = requireUser({role: 'admin', isVerified: true, isBlocked: false});
export const requireWorkerUser = requireUser({role: 'worker', isVerified: true, isBlocked: false});
export const requireClientUser = requireUser({role: 'client', isVerified: true, isBlocked: false});

export const populateUserWorker = memoize(
  (projection: UnknownObject): RequestHandler => async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    assert(req.user && req.user._id, 'Missing req.user._id');
    const {mongo: db} = req.app.locals;
    const Worker = db.model('Worker');
    const worker = await Worker.findOne({user: req.user!._id}, {projection});
    if (!worker) {
      next(createError(500, `Worker with user="${req.user!._id}" not found!`));
      return;
    }
    req.user!.worker = worker;
    next();
  }
);

export const populateUserClient = memoize(
  (projection: UnknownObject, population: UnknownObject = {}): RequestHandler => async (
    req: Request,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    assert(req.user && req.user._id, 'Missing req.user._id');
    const {mongo: db} = req.app.locals;
    const Client = db.model('Client');
    const client = await Client.findOne({user: req.user!._id}, {projection, population});
    if (!client) {
      next(createError(500, `Client with user="${req.user!._id}" not found!`));
      return;
    }
    req.user!.client = client;
    next();
  }
);
