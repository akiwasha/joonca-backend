// import log from '@joonca/utils-logger';
import createQueue from '@joonca/utils-queues';

import {REDIS_URI, REDIS_PASSWORD, PACKAGE_NAME} from 'src/config/env';

const QUEUE_NAME = `${PACKAGE_NAME}/notifications`;

const redisOptions = REDIS_PASSWORD
  ? {
      password: REDIS_PASSWORD
    }
  : {};

const queue = createQueue(QUEUE_NAME, REDIS_URI, {redis: redisOptions});

export default queue;
