import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {promisify} from 'util';
import passport from 'passport';
import log from '@joonca/utils-logger';

const authenticateDeviceAsync = promisify(passport.authenticate('device', {session: true}));

const router = createRouter();
export default router;

// router.param('worker', (req, res, next, id) => {
//   if (!id.match(/^[a-zA-Z0-9]{24}$/)) {
//     throw createError(400, 'Invalid device id');
//   }
//   next();
// });

router.post(
  '/workers/signUp',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const createdUser = await User.signUp(req.body, 'worker');
    res.json(createdUser);
  })
);

router.post(
  '/workers/confirmSignUp',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {username, verificationCode} = req.body;
    await User.confirmSignUp(username, verificationCode);
    // Authenticate with device
    await authenticateDeviceAsync(req, res);
    const {sessionID, user} = req;
    log.info(`Successful device login from ip="${req.ip}" with username="${user.username}"`);
    const session = {id: sessionID};
    res.json({user, session});
  })
);
