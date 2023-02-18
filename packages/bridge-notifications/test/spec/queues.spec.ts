import Queue from 'bull';
// import queue from 'src/queues/notifications';
import {testQueueJob} from '../utils';
import {__overrideMockedApplication, __overrideMockedMission} from 'src/api/joonca';

jest.mock('src/api/joonca');
jest.mock('@joonca/utils-comms/src/providers/mailjet');
jest.mock('@joonca/utils-comms/src/providers/onesignal');

// Bypass global mock
const {default: queue} = jest.requireActual('./../../src/queues/notifications');

beforeAll(() => Promise.all([queue.clean(0)]));
afterAll(() => Promise.all([queue.close()]));

afterEach(() => Promise.all([queue.empty()]));

describe('notificationsQueue', () => {
  it('should export functions', async () => {
    expect(typeof queue).toEqual('object');
    // expect(queue instanceof Queue).toBeTruthy();
  });
  it('should handle a "notifyUserAboutVerificationCode" job', async () => {
    const data = await testQueueJob(queue, 'notifyUserAboutVerificationCode', {
      verificationCode: '8888',
      phoneNumber: '+33605226225'
    });
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "notifyApplicationCreate" job', async () => {
    const data = await testQueueJob(queue, 'notifyClientAboutNewApplication', {applicationSid: 'FLpMP05wo'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
  // @TODO
  // it('should handle a "notifyClientAboutCancelledApplication" job', async () => {
  //   const data = await testQueueJob(queue, 'notifyClientAboutCancelledApplication', {applicationSid: 'FLpMP05wo'});
  //   expect(Object.keys(data)).toMatchSnapshot();
  // });
  it('should handle a "notifyWorkerAboutAcceptedApplication" job', async () => {
    __overrideMockedApplication({clientStatus: 'accepted'});
    const data = await testQueueJob(queue, 'notifyWorkerAboutAcceptedApplication', {applicationSid: 'FLpMP05wo'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "notifyWorkerAboutRejectedApplication" job', async () => {
    __overrideMockedApplication({clientStatus: 'rejected'});
    const data = await testQueueJob(queue, 'notifyWorkerAboutRejectedApplication', {applicationSid: 'FLpMP05wo'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "notifyWorkerAboutScheduledMission" job', async () => {
    __overrideMockedApplication({clientStatus: 'scheduled'});
    const data = await testQueueJob(queue, 'notifyWorkerAboutScheduledMission', {applicationSid: 'FLpMP05wo'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "notifyWorkerAboutRescheduledMission" job', async () => {
    __overrideMockedApplication({clientStatus: 'scheduled'});
    const data = await testQueueJob(queue, 'notifyWorkerAboutRescheduledMission', {applicationSid: 'FLpMP05wo'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "notifyClientAboutTerminatedMission" job', async () => {
    __overrideMockedMission({status: 'terminated'});
    const data = await testQueueJob(queue, 'notifyClientAboutTerminatedMission', {missionSid: 'I3IhuUnkb'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
});
