// import log from '@joonca/utils-logger';
import createQueue from '@joonca/utils-queues';
import {PACKAGE_NAME} from 'src/config/env';

const QUEUE_NAME = `${PACKAGE_NAME}/notifications`;
const queue = createQueue(QUEUE_NAME, {withMongo: true});

export default queue;
