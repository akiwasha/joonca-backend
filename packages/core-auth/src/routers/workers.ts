import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';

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
    const updatedUser = await User.confirmSignUp(username, verificationCode);
    res.json(updatedUser);
  })
);
