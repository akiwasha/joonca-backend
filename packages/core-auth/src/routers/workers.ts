import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {promisify} from 'util';
import passport from 'passport';
import log from 'src/utils/logger';

const authenticateDeviceAsync = promisify(passport.authenticate('device', {session: true}));

const router = createRouter();
export default router;

// router.param('worker', (req, res, next, id) => {
//   if (!id.match(/^[a-zA-Z0-9]{24}$/)) {
//     throw createError(400, 'Invalid device id');
//   }
//   next();
// });

// router.post(
//   '/workers/signUp',
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const User = db.model('User');
//     const createdUser = await User.signUp(req.body, 'worker');
//     res.json(createdUser);
//   })
// );

router.post(
  '/workers/confirmSignUp',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {username, verificationCode} = req.body;
    await User.confirmSignUpWorker(username, verificationCode);
    // Authenticate with device
    await authenticateDeviceAsync(req, res);
    const {sessionID, user} = req;
    const session = {id: sessionID};
    res.json({user, session});
  })
);

router.post(
  '/workers/requestVerificationCode',
  asyncHandler(async (req, res) => {
    console.log({body: req.body});
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {username} = req.body;
    await User.resendVerificationCode(username);
    res.json({success: true});
  })
);

router.get(
  '/workers/verify-email',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const token = req.query.token;
    const User = db.model('User');
    try {
      await User.verifyEmailWorkerUser(token);
      res.redirect('https://joonca.com/emailverificationresult?success=true');
    } catch (error) {
      if (
        error instanceof createError.HttpError &&
        error.status === 400 &&
        error.message === 'Email already verified'
      ) {
        res.redirect('https://joonca.com/emailverificationresult?error=emailalreadyverified');
        return;
      }
      res.redirect('https://joonca.com/emailverificationresult?success=false');
    }
  })
);

router.post(
  '/workers/send-email-verification',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const userId = req.user!._id;
    const token = await User.sendEmailVerificationWorkerUser(userId);
    res.json({token});
  })
);
