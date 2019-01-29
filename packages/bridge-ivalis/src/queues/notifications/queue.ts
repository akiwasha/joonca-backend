import log from '@joonca/utils-logger';
import createQueue from '@joonca/utils-queues';

import {REDIS_URI, PACKAGE_NAME} from 'src/config/env';

const QUEUE_NAME = `${PACKAGE_NAME}/notifications`;
const queue = createQueue(QUEUE_NAME, REDIS_URI);

// queue.add({action: 'pull'}, {repeat: {cron: '* * * * *'}});

export default queue;
