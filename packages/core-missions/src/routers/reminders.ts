import {requireAdminUser} from '@joonca/utils-auth';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import {defaultPlugins} from './plugins';

const router = createRouter();
export default router;

createResource('Reminder', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
