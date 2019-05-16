import notificationsQueue, * as notifications from './queues/notifications';
import ordersQueue, * as orders from './queues/orders';
import workersQueue, * as workers from './queues/workers';

export {notificationsQueue, ordersQueue, workersQueue};

export const queues = {notifications, orders, workers};
