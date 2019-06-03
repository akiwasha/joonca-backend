// @see https://sinonjs.org/releases/v7.3.2/fake-xhr-and-server/#fake-server

import Queue from 'bull';
import nock from 'nock';
import sinon from 'sinon';

import {__overrideMockedOrder, __overrideNamedFixture as __overrideIvalisFixture} from 'src/api/ivalis';
import {__overrideMockedMission, __overrideNamedFixture as __overrideJooncaFixture} from 'src/api/joonca';
import {JOONCA_API_ENDPOINT} from 'src/config/env';

import {testQueueJob} from '../utils';

jest.mock('src/api/ivalis');
jest.mock('src/api/joonca');

// Bypass global mock
const {default: notificationsQueue} = jest.requireActual('./../../src/queues/notifications');
const {default: ordersQueue} = jest.requireActual('./../../src/queues/orders');
const {default: workersQueue} = jest.requireActual('./../../src/queues/workers');

beforeAll(() => Promise.all([notificationsQueue.clean(0), ordersQueue.clean(0), workersQueue.clean(0)]));

afterAll(() => Promise.all([notificationsQueue.close(), ordersQueue.close(), workersQueue.close()]));

afterEach(() => Promise.all([notificationsQueue.empty(), ordersQueue.empty(), workersQueue.empty()]));

describe('notificationsQueue', () => {
  it('should export functions', async () => {
    expect(typeof notificationsQueue).toEqual('object');
    expect(notificationsQueue instanceof Queue).toBeTruthy();
  });
  it('should handle a "fetchIvalisNotifications" job with replied orders', async () => {
    const data = await testQueueJob(notificationsQueue, 'fetchIvalisNotifications', {});
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "fetchIvalisNotifications" job with replied worker related operations', async () => {
    __overrideIvalisFixture({notifications: 'notifications_2.json'});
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
  // @deprecated
  // it('should handle a "scheduleMissionFromIvalisOrder" job', async () => {
  //   __overrideMockedMission({status: 'scheduled', provider: 'ivalis', providerId: 'a0K1X000000t1eMUAQ'});
  //   const data = await testQueueJob(ordersQueue, 'scheduleMissionFromIvalisOrder', {missionSid: 'I3IhuUnkb'});
  //   expect(Object.keys(data)).toMatchSnapshot();
  // });
});

describe('workersQueue', () => {
  it('should export functions', async () => {
    expect(typeof workersQueue).toEqual('object');
    expect(workersQueue instanceof Queue).toBeTruthy();
  });
  it('should handle a "enrollWorkerToIvalisOrder" job', async () => {
    const data = await testQueueJob(workersQueue, 'enrollWorkerToIvalisOrder', {
      enrollmentSid: 'bILnejkTp'
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "createTimesheetFromIvalis" job with a missing timesheet', async () => {
    __overrideJooncaFixture({applications: 'application_2.json'});
    const data = await testQueueJob(workersQueue, 'createTimesheetFromIvalis', {
      recordId: 'a0U1l000000i5oLEAQ',
      notificationsIds: ['a0F1l000001EYz6EAG']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "createTimesheetFromIvalis" job with a 404 ivalis side', async () => {
    __overrideIvalisFixture({timesheet: 'timesheet_2.json'});
    __overrideJooncaFixture({applications: 'application_2.json'});
    const data = await testQueueJob(workersQueue, 'createTimesheetFromIvalis', {
      recordId: 'a0U1l000000hjPzEAI',
      notificationsIds: ['a0F1l000001EYyhEAG']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "updateTimesheetFromIvalis" wit an accepted job', async () => {
    __overrideIvalisFixture({timesheet: 'timesheet_accepted.json'});
    __overrideJooncaFixture({timesheet: 'timesheet_corrected.json'});
    const data = await testQueueJob(workersQueue, 'updateTimesheetFromIvalis', {
      recordId: 'a0U1l000000hjQ2EAI',
      notificationsIds: ['a0F1l000001EYz1EAG']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "updateTimesheetFromIvalis" with a re-corrected job', async () => {
    __overrideIvalisFixture({timesheet: 'timesheet_recorrected.json'});
    __overrideJooncaFixture({timesheet: 'timesheet_corrected.json'});
    const data = await testQueueJob(workersQueue, 'updateTimesheetFromIvalis', {
      recordId: 'a0U1l000000hjQ2EAI',
      notificationsIds: ['a0F1l000001EYz1EAG']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "updateTimesheetFromIvalis" with a denied job', async () => {
    __overrideIvalisFixture({timesheet: 'timesheet_denied.json'});
    __overrideJooncaFixture({timesheet: 'timesheet_corrected.json'});
    const data = await testQueueJob(workersQueue, 'updateTimesheetFromIvalis', {
      recordId: 'a0U1l000000hjQ2EAI',
      notificationsIds: ['a0F1l000001EYz1EAG']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "updatePersonFromIvalis" job', async () => {
    // __overrideJooncaFixture({timesheet: 'timesheet_1.json'});
    const data = await testQueueJob(workersQueue, 'updatePersonFromIvalis', {
      recordId: '0031l00000DFcetAAD',
      notificationsIds: ['a0F1l000001EYymEAG']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });

  it('should handle a "validateIvalisTimesheet" job', async () => {
    // __overrideJooncaFixture({timesheet: 'timesheet_1.json'});
    const data = await testQueueJob(workersQueue, 'validateIvalisTimesheet', {
      timesheetSid: 'abcd',
      notificationsIds: ['a0F1l000001EYymEAG']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });

  it('should handle a "correctIvalisTimesheet" job', async () => {
    // __overrideJooncaFixture({timesheet: 'timesheet_1.json'});
    const data = await testQueueJob(workersQueue, 'correctIvalisTimesheet', {
      timesheetSid: 'abcd',
      notificationsIds: ['a0F1l000001EYymEAG']
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
});
