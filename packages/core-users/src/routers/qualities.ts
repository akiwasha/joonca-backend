import {Router as createRouter} from 'express';
import createResource from '@mongozest/express-resource';
import {requireUser} from '@joonca/utils-auth';
import defaultPlugins from './plugins/defaultPlugins';

const router = createRouter();
export default router;

createResource('Quality', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins
}).build();
