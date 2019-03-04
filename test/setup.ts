process.env.NODE_DEBUG_VERBOSE = '1';
require('debug-utils').install();
require('dotenv').config();

jest.mock('@joonca/bridge-notifications/src/queues/notifications');
jest.mock('@joonca/bridge-ivalis/src/queues/notifications');
jest.mock('@joonca/bridge-ivalis/src/queues/orders');
