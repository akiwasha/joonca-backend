// import log from '@joonca/utils-logger';
import createQueue from '@joonca/utils-queues';
import {PACKAGE_NAME} from 'src/config/env';
import worker from './worker';

const QUEUE_NAME = `${PACKAGE_NAME}/workers`;
const queue = createQueue(QUEUE_NAME, {worker});

export default queue;
