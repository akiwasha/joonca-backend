// import log from '@joonca/utils-logger';
import createQueue from '@joonca/utils-queues';
import {PACKAGE_NAME} from 'src/config/env';
import log from 'src/utils/logger';
import worker from './worker';

const QUEUE_NAME = `${PACKAGE_NAME.split('/')[1]}/notifications`;
const queue = createQueue(QUEUE_NAME, {worker, log});

export default queue;
