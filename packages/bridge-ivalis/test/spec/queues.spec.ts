import Queue from 'bull';
import {testQueueJob} from '../utils';
import {queue as notificationsQueue} from './../../src/queues/notifications';
import {queue as ordersQueue} from './../../src/queues/orders';

jest.mock('src/api/ivalis');
jest.mock('src/api/joonca');

beforeAll(() => Promise.all([notificationsQueue.clean(0), ordersQueue.clean(0)]));

afterAll(() => Promise.all([notificationsQueue.close(), ordersQueue.close()]));

afterEach(() => Promise.all([notificationsQueue.empty(), ordersQueue.empty()]));

describe('notificationsQueue', () => {
  it('should export functions', async () => {
    expect(typeof notificationsQueue).toEqual('object');
    expect(notificationsQueue instanceof Queue).toBeTruthy();
  });
  it('should handle a "fetch" job', async () => {
    const data = await testQueueJob(notificationsQueue, 'fetch', {});
    expect(Object.keys(data)).toMatchSnapshot();
  });
});

describe('ordersQueue', () => {
  it('should export functions', async () => {
    expect(typeof ordersQueue).toEqual('object');
    expect(ordersQueue instanceof Queue).toBeTruthy();
  });
  it('should handle a "create" job', async () => {
    const data = await testQueueJob(ordersQueue, 'create', {
      recordId: 'a0K1X0000000pgZUAQ'
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
});
