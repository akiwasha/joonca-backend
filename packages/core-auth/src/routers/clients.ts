import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import passport from 'passport';
import {promisify} from 'util';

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
    const createdUser = await User.signUpClientUserAndOrg(req.body);
    res.json(createdUser);
  })
);

// router.post(
//   '/clients/signUp',
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const User = db.model('User');
//     const createdUser = await User.signUpClient(req.body);
//     res.json(createdUser);
//   })
// );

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

router.post(
  ['/clients/requestCode', '/clients/me/requestCode'],
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {username} = req.body;
    const result = await User.requestCodeClient(username);
    res.json(result);
  })
);
