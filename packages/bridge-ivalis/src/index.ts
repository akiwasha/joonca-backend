import notificationsQueue, * as notifications from './queues/notifications';
import ordersQueue, * as orders from './queues/orders';

export {notificationsQueue, ordersQueue};

export const queues = {notifications, orders};
