import {requireAdminUser} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import defaultPlugins from './plugins/defaultPlugins';

const router = createRouter();
export default router;

// router.post(
//   '/workers/createProfile',
//   requireUser({role: 'worker'}),
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const Worker = db.model('Worker');
//     const createdWorker = await Worker.createProfile(req.body, req.user._id);
//     res.json(createdWorker);
//   })
// );

// router.use()

createResource('Organization', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
