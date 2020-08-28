import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {promisify} from 'util';
import passport from 'passport';
import log from 'src/utils/logger';

const authenticateLocalAsync = promisify(passport.authenticate('local', {session: true}));

const router = createRouter();
export default router;

// router.param('worker', (req, res, next, id) => {
//   if (!id.match(/^[a-zA-Z0-9]{24}$/)) {
//     throw createError(400, 'Invalid device id');
//   }
//   next();
// });

router.post(
  '/clients/signUp',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const createdUser = await User.signUpClient(req.body);
    res.json(createdUser);
  })
);

router.post(
  '/clients/confirmSignUp',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {username, verificationCode} = req.body;
    await User.confirmSignUpClient(username, verificationCode);
    // Authenticate locally
    await authenticateLocalAsync(req, res);
    const {sessionID, user} = req;
    const session = {id: sessionID};
    res.json({user, session});
  })
);
