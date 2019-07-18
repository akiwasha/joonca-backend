import * as comms from './../../src';
import {getFixture} from '../../../../test/utils/app';

jest.mock('@slack/webhook');

describe('@joonca/utils-comms', () => {
  it('should export functions', () => {
    expect(Object.keys(comms)).toMatchSnapshot();
    expect(Object.keys(comms).map(k => typeof comms[k])).toMatchSnapshot();
  });
  it('should sendSlackMessage', async () => {
    await comms.sendSlackMessage({
      text: "I've got news for you..."
    });
  });
  it('should notifySlackAboutCreatedUser', async () => {
    const createdUser = getFixture('user.workerBeforeOnboarding');
    await comms.notifySlackAboutCreatedUser(createdUser);
  });
  it('should notifySlackAboutCreatedWorker', async () => {
    const createdWorker = getFixture('worker.beforeOnboarding');
    await comms.notifySlackAboutCreatedWorker(createdWorker);
  });
});
