import {requireAdminUser} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import defaultPlugins from './plugins/defaultPlugins';

const router = createRouter();
export default router;

createResource('Quality', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
