// import {routers as fileRouters} from '@joonca/core-files';
import {Router as createRouter} from 'express';
import {requireAdminUser} from '@joonca/utils-auth';
import {REDIS_URI, IS_PROD} from 'src/config/env';
import Arena from 'bull-arena';

import {Request, Response, NextFunction} from 'express';
import {asyncHandler} from '@mongozest/express-resource';
import {workersQueue} from '@joonca/bridge-ivalis';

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
    // basePath: '/arena',

    // Let express handle the listening.
    disableListen: true
  }
);

const queues = createRouter();
const skipMiddleware = (req: Request, res: Response, next: NextFunction) => {
  next();
};
queues.use('/arena', IS_PROD ? requireAdminUser : skipMiddleware, arena);

queues.post(
  '/bridge-ivalis/workers/add/:name',
  IS_PROD ? requireAdminUser : skipMiddleware,
  asyncHandler(async (req, res) => {
    const {name} = req.params;
    const job = await workersQueue.add(name, req.body);
    res.json(job);
  })
);

export default {
  queues
};
