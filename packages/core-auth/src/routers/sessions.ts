// @docs https://github.com/expressjs/multer

import {requireAdminUser, requireUser} from '@joonca/utils-auth';
import {Request, Response, Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import passport from 'passport';
import log from 'src/utils/logger';
import {promisify} from 'util';

// import log from './../utils/logger';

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

const handleLogInError = async (err: Error, req: Request, res: Response) => {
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
      await handleLogInError(err, req, res);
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
      const session = {id: sessionID};
      res.json({user, session});
    } catch (err) {
      await handleLogInError(err, req, res);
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
    const user = await User.findOne(req.user._id, {projection: {password: 0}});
    log.info(`Successful refresh from ip="${req.ip}" with username="${user.username}"`);
    // setTimeout(() => {
    res.json({user, session});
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
