// @docs https://github.com/expressjs/multer

import {Router as createRouter, Request, Response, NextFunction} from 'express';
import passport from 'passport';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';
import {promisify} from 'util';
import {requireUser} from '@joonca/utils-auth';

import log from '@joonca/utils-logger';
// import log from './../utils/logger';

const authenticateLocalAsync = promisify(passport.authenticate('local', {session: true}));
const authenticateDeviceAsync = promisify(passport.authenticate('device', {session: true}));

const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.isAuthenticated()) {
    next(createError(401));
  }
  next();
};

const router = createRouter();
export default router;

// const handleLogInSuccess = async (user: any, req: Request, res: Response, next: NextFunction) => {
//   // req.logIn(user, function(err) {
//   //   if (err) { return next(err); }
//   //   return res.redirect('/users/' + user.username);
//   // });
//   log.info(`Successful login from ip="${req.ip}" with username="${user.username}"`);
//   const session = {id: req.sessionID};
//   res.json({user, session});
// };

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
  '/login/device',
  asyncHandler(async (req, res, next) => {
    try {
      // @NOTE does call req.logIn (we get a populated req)
      await authenticateDeviceAsync(req, res);
      const {sessionID, user} = req;
      log.info(`Successful device login from ip="${req.ip}" with username="${user.username}"`);
      const session = {id: sessionID};
      res.json({user, session});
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

router.post(
  '/login',
  asyncHandler(async (req, res, next) => {
    try {
      // @NOTE does call req.logIn (we get a populated req)
      await authenticateLocalAsync(req, res);
      const {sessionID, user} = req;
      log.info(`Successful local login from ip="${req.ip}" with username="${user.username}"`);
      const session = {id: sessionID};
      res.json({user, session});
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

router.post(
  '/logout',
  requireUser({}),
  asyncHandler(async (req, res, next) => {
    const {username} = req.user;
    req.logout();
    log.info(`Successful logout from ip="${req.ip}" with username="${username}"`);
    res.json({
      ok: 1
    });
  })
);

router.get(
  '/me',
  requireUser({isBlocked: false}),
  asyncHandler(async (req, res, next) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {sessionID} = req;
    const session = {id: sessionID};
    const user = await User.findOne(req.user._id, {projection: {password: 0}});
    log.info(`Successful refresh from ip="${req.ip}" with username="${user.username}"`);
    res.json({user, session});
  })
);

router.get(
  '/sessions',
  requireUser({role: 'admin', isBlocked: false}),
  asyncHandler(async (req, res, next) => {
    const {sessionStore} = req.app.locals;
    // const {populate} = req.query;
    // d({populate});
    const sessions = await new Promise((resolve, reject) => {
      sessionStore.all((err, res) => {
        err ? reject(err) : resolve(res);
      });
    });
    res.json(sessions);
  })
);
