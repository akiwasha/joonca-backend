// @docs https://github.com/expressjs/multer

import {Router as createRouter} from 'express';
import assert from 'assert';
import multer from 'multer';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';

import {STORAGE_ROOT_PATH, STORAGE_MAX_FILE_SIZE} from './../config/env';

const router = createRouter();
export default router;

const requireUser = (req, res, next) => {
  assert(req.user._id, 'Missing required `req.user._id`');
  next();
};

// Upload related routes
const upload = multer({
  dest: `${STORAGE_ROOT_PATH}/uploads/`,
  limits: {
    fileSize: STORAGE_MAX_FILE_SIZE
  }
});
// router.param('worker', (req, res, next, id) => {
//   if (!id.match(/^[a-zA-Z0-9]{24}$/)) {
//     throw createError(400, 'Invalid device id');
//   }
//   next();
// });

router.post(
  '/files/upload',
  requireUser,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const File = db.model('File');
    const createdFile = await File.uploadSingle(req.file, {...req.body, owner: req.user._id, createdBy: req.user._id});
    res.json(createdFile);
  })
);
