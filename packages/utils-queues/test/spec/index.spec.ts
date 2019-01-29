import queueFactory from './../../src';

describe('@joonca/utils-queues', () => {
  it('should export functions', () => {
    expect(typeof queueFactory).toEqual('function');
  });
});
