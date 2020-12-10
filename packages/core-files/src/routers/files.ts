// @docs https://github.com/expressjs/multer

import {requireAdminUser, requireUser} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import multer from 'multer';
import {STORAGE_MAX_FILE_SIZE, STORAGE_ROOT_PATH} from './../config/env';
import defaultPlugins from './plugins/defaultPlugins';
import log, {chalkString} from 'src/utils/logger';

const router = createRouter();
export default router;

// Upload related routes
const upload = multer({
  dest: `${STORAGE_ROOT_PATH}/uploads/`,
  limits: {
    fileSize: STORAGE_MAX_FILE_SIZE
  }
});

const OID_REGEX = /^[a-z0-9]{24}$/i;
// const SID_REGEX = /^[a-z0-9\-_]{7,14}$/i;

router.param('fileId', (req, res, next, id) => {
  if (!id.match(OID_REGEX)) {
    throw createError(400, 'Invalid file id');
  }
  next();
});

router.post(
  '/files/upload',
  requireUser({isVerified: true, isBlocked: false}),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const File = db.model('File');
    const isAdmin = req.user.role === 'admin';
    const options = {...req.body, ...req.query};
    // Allow owner override for admins
    const owner = isAdmin && options.owner ? options.owner : req.user._id;
    // Allow public level for admins only
    if (options.level === 'public') {
      if (req.user.role === 'client') {
        const {key} = options;
        const matches = key.match(/^organizations\/[a-z0-9\-_]{7,14}$/i);
        if (!matches) {
          throw createError(403);
        }
        // @TODO check Sid
        // const [, organizationSid] = matches;
        // d({organizationSid});
      } else if (!isAdmin) {
        throw createError(403);
      }
    }
    const createdFile = await File.uploadSingle(req.file, {
      ...options,
      owner,
      createdBy: req.user._id
    });
    res.json(createdFile);
  })
);

router.get(
  '/files/contents/public/*',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const File = db.model('File');
    const key = req.params[0];
    const uri = `public/${key}`;
    const file = await File.findOne({uri}, {projection: {_id: 1, path: 1}});
    if (!file) {
      throw createError(404);
    }
    res.sendFile(file.path, {root: STORAGE_ROOT_PATH});
  })
);

router.get(
  '/files/contents/:level/:owner/*',
  requireUser({isVerified: true, isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const File = db.model('File');
    const {level, owner} = req.params;
    const key = req.params[0];
    const uri = `${level}/${owner}/${key}`;
    const file = await File.findOne({uri}, {projection: {_id: 1, level: 1, owner: 1, path: 1}});
    if (!file) {
      log.warn(`Failed to find request ${level} file with uri=${chalkString(uri)}`);
      throw createError(404);
    }
    if (file.level === 'private') {
      const {_id: userId, role: userRole} = req.user;
      const isAuthorized = userRole === 'admin' || userId.equals(file.owner);
      if (!isAuthorized) {
        throw createError(401);
      }
    }
    res.sendFile(file.path, {root: STORAGE_ROOT_PATH});
  })
);

router.get(
  '/files/:fileId/contents',
  requireUser({isVerified: true, isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const File = db.model('File');
    const {fileId} = req.params;
    const file = await File.findById(fileId, {projection: {_id: 1, path: 1}});
    if (!file) {
      throw createError(404);
    }
    if (file.level === 'private') {
      const {_id: userId, role: userRole} = req.user;
      const isAuthorized = userRole === 'admin' || userId.equals(file.owner);
      if (!isAuthorized) {
        throw createError(401);
      }
    }
    res.sendFile(file.path);
  })
);

router.post(
  '/files/:fileId/activate',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const File = db.model('File');
    const {fileId} = req.params;
    const result = await File.activate({_id: fileId}, req.query);
    res.json(result);
  })
);

createResource('File', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
