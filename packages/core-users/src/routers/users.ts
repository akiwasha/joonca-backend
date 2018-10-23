import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
// import {ObjectId} from 'mongodb';
// import createError from 'http-errors';

const router = createRouter();
export default router;

// router.get('/me', (req, res) => {
//   res.json({foo: 'bar', ...req.query});
// });

// router.post('/me', (req, res) => {
//   res.json({foo: 'bar', ...req.query});
// });

// router.post(
//   '/users/signIn',
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const User = db.model('User');
//     const {username, password} = req.body;
//     d({username, password});
//     res.json({ok: 1});
//   })
// );
