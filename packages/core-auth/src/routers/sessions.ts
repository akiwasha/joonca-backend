// @docs https://github.com/expressjs/multer

import {requireAdminUser, requireUser} from '@joonca/utils-auth';
import {Request, Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import passport from 'passport';
import {USER_PROJECTION} from 'src/strategies/local';
import log from 'src/utils/logger';
import createError from 'http-errors';
import {promisify} from 'util';

const authenticateLocalAsync = promisify(passport.authenticate('local', {session: true}));
const authenticateDeviceAsync = promisify(passport.authenticate('device', {session: true}));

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

const handleLogInError = async (err: Error, req: Request) => {
  const remoteAddress = req.ip;
  const {userAgent = 'n/a'} = req.headers;
  const {username = 'n/a', phoneNumber, email} = req.body;
  log.warn(
    `Failed login attempt with username="${
      phoneNumber || email || username
    }" from ip="${remoteAddress}", userAgent="${userAgent}", got error="${err.toString()}".`
  );
  throw err;
};

// @TODO https://github.com/AdamPflug/express-brute

router.post(
  '/login/device',
  asyncHandler(async (req, res) => {
    try {
      // @NOTE does call req.logIn (we get a populated req)
      await authenticateDeviceAsync(req, res);
      const {sessionID, user} = req;
      const session = {id: sessionID};
      res.json({user, session});
    } catch (err) {
      await handleLogInError(err, req);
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
  asyncHandler(async (req, res) => {
    try {
      // @NOTE does call req.logIn (we get a populated req)
      await authenticateLocalAsync(req, res);
      const {sessionID, user} = req;
      const {mongo: db} = req.app.locals;
      const Client = db.model('Client');
      const session = {id: sessionID};
      if (user?.passwordExpiresAt && user?.passwordExpiresAt < Date.now()) {
        throw createError(403, 'Password expired');
      }
      if (user?.role === 'client') {
        const canClientLogin = await Client.canClientLogin(user._id);
        if (!canClientLogin) {
          throw createError(403, 'Ce compte est bloqué.');
        }
      }
      res.json({user, session});
    } catch (err) {
      await handleLogInError(err, req);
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
  '/users/:_id/impersonate',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {_id: userId} = req.params;
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const user = await User.findById(userId, {
      projection: USER_PROJECTION
    });
    await new Promise<void>((resolve, reject) => {
      req.logIn(user, (err) => {
        err ? reject(err) : resolve();
      });
    });
    res.json({
      ok: 1
    });
  })
);

router.post(
  '/logout',
  asyncHandler(async (req, res) => {
    req.logout();
    if (req.user) {
      const {username} = req.user;
      log.info(`Successful logout from ip="${req.ip}" with username="${username}"`);
    }
    res.json({
      ok: 1
    });
  })
);

router.get(
  '/me',
  requireUser({isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {sessionID} = req;
    const session = {id: sessionID};
    const user = await User.findOne(req.user!._id, {projection: {password: 0}});
    log.info(`Successful refresh from ip="${req.ip}" with username="${user.username}"`);
    // setTimeout(() => {
    res.json({user, session});
    // }, 5 * 1000);
  })
);

router.post(
  '/new-password',
  requireUser({isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const user = await User.updateById(
      req.user!._id,
      {
        $set: {
          password: req.body.password
        },
        $unset: {
          passwordExpiresAt: 1
        }
      },
      {projection: {password: 0}}
    );
    log.info(`Successful password change from ip="${req.ip}" with username="${user.username}"`);
    // setTimeout(() => {
    res.json({user});
    // }, 5 * 1000);
  })
);

router.get(
  '/sessions',
  requireAdminUser,
  asyncHandler(async (req, res) => {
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
