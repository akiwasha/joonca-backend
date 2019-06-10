process.env.NODE_DEBUG_VERBOSE = '1';
require('debug-utils').install();
require('dotenv').config();

// mock queues
jest.mock('@joonca/bridge-notifications/src/queues/notifications');
jest.mock('@joonca/bridge-ivalis/src/queues/notifications');
jest.mock('@joonca/bridge-ivalis/src/queues/orders');
jest.mock('@joonca/bridge-ivalis/src/queues/workers');
jest.mock('@joonca/service-warden/src/queues/warden');
