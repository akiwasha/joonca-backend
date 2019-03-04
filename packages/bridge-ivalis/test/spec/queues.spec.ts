import Queue from 'bull';
import {testQueueJob} from '../utils';
import {queue as notificationsQueue} from './../../src/queues/notifications';
import {queue as ordersQueue} from './../../src/queues/orders';
import {__overrideMockedMission} from 'src/api/joonca';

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
  it('should handle a "fetchIvalisNotifications" job', async () => {
    const data = await testQueueJob(notificationsQueue, 'fetchIvalisNotifications', {});
    expect(Object.keys(data)).toMatchSnapshot();
  });
});

describe('ordersQueue', () => {
  it('should export functions', async () => {
    expect(typeof ordersQueue).toEqual('object');
    expect(ordersQueue instanceof Queue).toBeTruthy();
  });
  it('should handle a "createMissionFromIvalisOrder" job', async () => {
    const data = await testQueueJob(ordersQueue, 'createMissionFromIvalisOrder', {
      recordId: 'a0K1X000000t1eMUAQ'
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "scheduleMissionFromIvalisOrder" job', async () => {
    __overrideMockedMission({status: 'scheduled', provider: 'ivalis', providerId: 'a0K1X000000t1eMUAQ'});
    const data = await testQueueJob(ordersQueue, 'scheduleMissionFromIvalisOrder', {missionSid: 'I3IhuUnkb'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
});
