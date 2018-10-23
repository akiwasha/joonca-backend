import {createLogger} from './../src/bunyan';

describe('bunyan', () => {
  it('should export a createLogger function', () => {
    expect(typeof createLogger).toEqual('function');
  });
});
