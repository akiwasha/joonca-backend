// @docs https://github.com/expressjs/multer

import {Router as createRouter} from 'express';
import assert from 'assert';
import multer from 'multer';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
import createError from 'http-errors';
import {requireUser} from '@joonca/core-auth';

import {STORAGE_ROOT_PATH, STORAGE_MAX_FILE_SIZE} from './../config/env';

const router = createRouter();
export default router;

// Upload related routes
const upload = multer({
  dest: `${STORAGE_ROOT_PATH}/uploads/`,
  limits: {
    fileSize: STORAGE_MAX_FILE_SIZE
  }
});
router.param('fileId', (req, res, next, id) => {
  if (!id.match(/^[a-zA-Z0-9]{24}$/)) {
    throw createError(400, 'Invalid device id');
  }
  next();
});

router.post(
  '/files/upload',
  requireUser({role: 'admin'}),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const File = db.model('File');
    const createdFile = await File.uploadSingle(req.file, {...req.body, ...req.query, owner: req.user._id, createdBy: req.user._id});
    res.json(createdFile);
  })
);

router.get(
  '/files/:fileId/contents',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const File = db.model('File');
    const {fileId} = req.params;
    const file = await File.findById(fileId, {projection: {_id: 1, path: 1}});
    if (!file) {
      throw createError(404);
    }
    res.sendFile(file.path);
  })
);
