import {requireAuthentication, requireUser} from './../../src';

describe('@joonca/utils-auth', () => {
  it('should export functions', () => {
    expect(typeof requireAuthentication).toEqual('function');
    expect(typeof requireUser).toEqual('function');
  });
});
