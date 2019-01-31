import {createQueue} from './../../src';

describe('@joonca/utils-queues', () => {
  it('should export functions', () => {
    expect(typeof createQueue).toEqual('function');
  });
});
