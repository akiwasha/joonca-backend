import {sendSms, sendEmail, sendNotification} from './../../src';

describe('@joonca/utils-comms', () => {
  it('should export functions', () => {
    expect(typeof sendSms).toEqual('function');
    expect(typeof sendEmail).toEqual('function');
    expect(typeof sendNotification).toEqual('function');
  });
});
