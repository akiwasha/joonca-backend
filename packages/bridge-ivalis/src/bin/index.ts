require('debug-utils').default();
import {queue as notificationsQueue, worker as notificationsWorker} from './../queues/notifications';
import {queue as ordersQueue, worker as ordersWorker} from './../queues/orders';

notificationsQueue.process('*', 1, notificationsWorker);
notificationsQueue.add('fetch', {});
