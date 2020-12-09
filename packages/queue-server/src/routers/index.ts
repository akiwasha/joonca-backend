import {notificationsQueue as ivalisNotificationsQueue, ordersQueue, workersQueue} from '@joonca/bridge-ivalis';
import {notificationsQueue} from '@joonca/bridge-notifications';
import {wardenQueue} from '@joonca/service-warden';
import {requireAdminUser} from '@joonca/utils-auth';
import {IS_TEST} from '@joonca/utils-server/src/config/env';
import Bull from 'bull';
import Arena from 'bull-arena';
import {NextFunction, Request, Response, Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createError from 'http-errors';
import {ClientOpts} from 'redis';
import {IS_DEV, REDIS_PASSWORD, REDIS_URI_QUEUES} from 'src/config/env';
import {parse} from 'url';

const {hostname: host, port, pathname} = parse(REDIS_URI_QUEUES);
// Add support for a separate password input
const REDIS_OPTIONS: ClientOpts = {
  host: host || '127.0.0.1',
  port: parseInt(port || '6379', 10),
  db: parseInt((pathname || '/0').slice(1), 10),
  password: REDIS_PASSWORD
};

const arena = Arena(
  {
    Bull,
    queues: [
      {
        name: 'bridge-notifications/notifications',
        hostId: 'local',
        redis: REDIS_OPTIONS
      },
      {
        name: 'service-warden/warden',
        hostId: 'local',
        redis: REDIS_OPTIONS
      },
      {
        name: 'bridge-ivalis/notifications',
        hostId: 'local',
        redis: REDIS_OPTIONS
      },
      {
        name: 'bridge-ivalis/orders',
        hostId: 'local',
        redis: REDIS_OPTIONS
      },
      {
        name: 'bridge-ivalis/workers',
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

const REQUIRES_AUTH = !(IS_DEV || IS_TEST);

const queues = createRouter();
const skipMiddleware = (req: Request, res: Response, next: NextFunction) => {
  next();
};
queues.use('/arena', REQUIRES_AUTH ? requireAdminUser : skipMiddleware, arena);

queues.post(
  '/bridge-ivalis/:queueName/add/:jobName',
  REQUIRES_AUTH ? requireAdminUser : skipMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const {queueName, jobName} = req.params;
    let job;
    switch (queueName) {
      case 'notifications': {
        job = await ivalisNotificationsQueue.add(jobName, req.body);
        break;
      }
      case 'orders': {
        job = await ordersQueue.add(jobName, req.body);
        break;
      }
      case 'workers': {
        job = await workersQueue.add(jobName, req.body);
        break;
      }
      default:
        throw createError(400);
    }
    res.json(job);
  })
);

queues.post(
  '/bridge-notifications/:queueName/add/:jobName',
  REQUIRES_AUTH ? requireAdminUser : skipMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const {queueName, jobName} = req.params;
    let job;
    switch (queueName) {
      case 'notifications': {
        job = await notificationsQueue.add(jobName, req.body);
        break;
      }
      default:
        throw createError(400);
    }
    res.json(job);
  })
);

queues.post(
  '/service-warden/:queueName/add/:jobName',
  REQUIRES_AUTH ? requireAdminUser : skipMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const {queueName, jobName} = req.params;
    let job;
    switch (queueName) {
      case 'warden': {
        job = await wardenQueue.add(jobName, req.body);
        break;
      }
      default:
        throw createError(400);
    }
    res.json(job);
  })
);

export default {
  queues
};
