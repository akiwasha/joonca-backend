import {createServer} from './../../src';

describe('@joonca/utils-server', () => {
  it('should export functions', () => {
    expect(typeof createServer).toEqual('function');
  });
});
