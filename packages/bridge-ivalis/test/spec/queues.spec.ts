import Queue from 'bull';
import {testQueueJob} from '../utils';
import {__overrideMockedMission} from 'src/api/joonca';
import {__overrideMockedOrder} from 'src/api/ivalis';

jest.mock('src/api/ivalis');
jest.mock('src/api/joonca');

// Bypass global mock
const {default: notificationsQueue} = jest.requireActual('./../../src/queues/notifications');
const {default: ordersQueue} = jest.requireActual('./../../src/queues/orders');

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
      recordId: 'a0K1X000000t1eMUAQ',
      notificationsIds: ['a0F1X0000005FS1UAM']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "updateMissionFromIvalisOrder" job with an "accepted" status', async () => {
    __overrideMockedOrder({status: 'accepted'});
    const data = await testQueueJob(ordersQueue, 'updateMissionFromIvalisOrder', {
      recordId: 'a0K1X000000t1eMUAQ',
      notificationsIds: ['a0F1X0000005FS1UAM']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "updateMissionFromIvalisOrder" job with a "cancelled" status', async () => {
    __overrideMockedOrder({status: 'cancelled'});
    const data = await testQueueJob(ordersQueue, 'updateMissionFromIvalisOrder', {
      recordId: 'a0K1X000000t1eMUAQ',
      notificationsIds: ['a0F1X0000005FS1UAM']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "scheduleMissionFromIvalisOrder" job', async () => {
    __overrideMockedMission({status: 'scheduled', provider: 'ivalis', providerId: 'a0K1X000000t1eMUAQ'});
    const data = await testQueueJob(ordersQueue, 'scheduleMissionFromIvalisOrder', {missionSid: 'I3IhuUnkb'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
});
