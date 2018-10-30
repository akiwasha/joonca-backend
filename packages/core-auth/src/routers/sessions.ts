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

const handleLogInSuccess = async (user: any, req: Request, res: Response, next: NextFunction) => {
  // req.logIn(user, function(err) {
  //   if (err) { return next(err); }
  //   return res.redirect('/users/' + user.username);
  // });
  const session = {id: req.sessionID};
  res.json({user, session});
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
      // @NOTE does call req.logIn (we get a populated req)
      await authenticateLocalAsync(req, res);
      await handleLogInSuccess(req.user, req, res, next);
    } catch (err) {
      await handleLogInError(err, req, res, next);
    }
    // @NOTE does not call req.logIn
    // passport.authenticate('local', (err, user) => {
    //   if (err) {
    //     handleLogInError(err, req, res, next);
    //     return;
    //   }
    //   handleLogInSuccess(user, req, res, next);
    // })(req, res, next);
  })
);
