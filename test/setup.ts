/* eslint-disable @typescript-eslint/no-namespace */

process.env.NODE_DEBUG_VERBOSE = '1';
// require('debug-utils').install();
import {log, warn} from 'console';
import {inspect} from 'util';

declare global {
  namespace NodeJS {
    interface Global {
      d: Console['warn'];
      dd: Console['warn'];
    }
  }
}

global.d = (...args: unknown[]) =>
  setImmediate(() => log('🔴 ' + inspect(args.length > 1 ? args : args[0], {colors: true, depth: 10}) + '\n'));
global.dd = (...args: unknown[]) => {
  global.d(...args);
  expect(1).toEqual(2);
};

require('dotenv').config();

// mock queues
// jest.mock('@joonca/bridge-notifications/src/queues/notifications');
// jest.mock('@joonca/bridge-ivalis/src/queues/notifications');
// jest.mock('@joonca/bridge-ivalis/src/queues/orders');
// jest.mock('@joonca/bridge-ivalis/src/queues/workers');
// jest.mock('@joonca/service-warden/src/queues/warden');
