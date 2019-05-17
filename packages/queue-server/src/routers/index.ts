// import {routers as fileRouters} from '@joonca/core-files';
import {Router as createRouter, Request, Response, NextFunction} from 'express';
import {requireAdminUser} from '@joonca/utils-auth';
import {RedisOptions} from 'ioredis';
import Arena from 'bull-arena';
import {parse} from 'url';
import {asyncHandler} from '@mongozest/express-resource';
import {workersQueue} from '@joonca/bridge-ivalis';

import {REDIS_URI, REDIS_PASSWORD, IS_PROD} from 'src/config/env';

const {hostname: host, port, pathname} = parse(REDIS_URI);
// Add support for a separate password input
const REDIS_OPTIONS: RedisOptions = {
  host: host || '127.0.0.1',
  port: parseInt(port || '6379', 10),
  db: parseInt((pathname || '/0').slice(1), 10),
  password: REDIS_PASSWORD
};

const arena = Arena(
  {
    queues: [
      {
        name: '@joonca/bridge-notifications/notifications',
        hostId: 'local',
        redis: REDIS_OPTIONS
      },
      {
        name: '@joonca/service-warden/warden',
        hostId: 'local',
        redis: REDIS_OPTIONS
      },
      {
        name: '@joonca/bridge-ivalis/notifications',
        hostId: 'local',
        redis: REDIS_OPTIONS
      },
      {
        name: '@joonca/bridge-ivalis/orders',
        hostId: 'local',
        redis: REDIS_OPTIONS
      },
      {
        name: '@joonca/bridge-ivalis/workers',
        hostId: 'local',
        redis: REDIS_OPTIONS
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
