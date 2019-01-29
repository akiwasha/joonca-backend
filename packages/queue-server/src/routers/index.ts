// import {routers as fileRouters} from '@joonca/core-files';
import {Router as createRouter} from 'express';
import {requireUser} from '@joonca/utils-auth';
import {REDIS_URI} from '../config/env';
import Arena from 'bull-arena';

const arena = Arena(
  {
    queues: [
      {
        name: '@joonca/bridge-ivalis/notifications',
        hostId: 'local',
        url: REDIS_URI
      },
      {
        name: '@joonca/bridge-ivalis/orders',
        hostId: 'local',
        url: REDIS_URI
      }
    ]
  },
  {
    // Make the arena dashboard become available at {my-site.com}/arena.
    basePath: '/queues',

    // Let express handle the listening.
    disableListen: true
  }
);

const queues = createRouter();
queues.use('/', requireUser({role: 'admin', isVerified: true, isBlocked: false}), arena);

export default {
  queues
};
