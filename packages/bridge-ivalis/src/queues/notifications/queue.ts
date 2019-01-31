// import log from '@joonca/utils-logger';
import createQueue from '@joonca/utils-queues';

import {REDIS_URI, REDIS_PASSWORD, PACKAGE_NAME} from 'src/config/env';

const QUEUE_NAME = `${PACKAGE_NAME}/notifications`;

const REDIS_URI_WITH_PASSWORD = REDIS_URI.replace('redis://', `redis://${REDIS_PASSWORD ? `${REDIS_PASSWORD}@` : ''}`);
d({REDIS_URI_WITH_PASSWORD});
const queue = createQueue(QUEUE_NAME, REDIS_URI_WITH_PASSWORD);

export default queue;
