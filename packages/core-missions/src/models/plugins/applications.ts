import {populateUserWorker, requireUser} from '@joonca/utils-auth';
import createResource from '@mongozest/express-resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';

import defaultPlugins from './plugins/defaultPlugins';

const router = createRouter();
export default router;

router.get(
  '/worker/applications',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const applications = await Application.aggregateForWorker(
      {workerHasArchived: false, clientStatus: {$ne: 'scheduled'}},
      req.user
    );
    res.json(applications);
  })
);

router.get(
  '/worker/assignments',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const applications = await Application.aggregateForWorker(
      {workerHasArchived: false, clientStatus: 'scheduled'},
      req.user
    );
    res.json(applications);
  })
);

// @TODO add plugin for sid param handling
createResource('Application', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins,
  paths: ['/applications', '/missions/:mission/applications'],
  params: {
    mission: async (_sid: string, model) => {
      const missionId = await model.otherModel('Mission').lazyIdFromSid(_sid);
      if (!missionId) {
        throw createError(404);
      }
      return {mission: missionId};
    }
  }
}).build();

// @TODO {$or: [{role: 'admin'}]}
router.post(
  '/worker/applications/:_sid/cancel',
  requireUser({role: 'worker', isBlocked: false}),
  populateUserWorker({_id: 1}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.workerCancel(_sid, req.user);
    res.json(result);
  })
);

// @TODO {$or: [{role: 'client'}]} or as client
router.post(
  '/missions/:mission/applications/:_sid/accept',
  requireUser({role: 'admin', isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.clientAccept(_sid, req.user);
    res.json(result);
  })
);

// @TODO {$or: [{role: 'client'}]} or as client
router.post(
  '/missions/:mission/applications/:_sid/reject',
  requireUser({role: 'admin', isBlocked: false}),
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Application = db.model('Application');
    const {_sid} = req.params;
    const result = await Application.clientReject(_sid, req.user);
    res.json(result);
  })
);
