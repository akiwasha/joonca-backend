import {parseActivities} from './../../src';

describe('@joonca/utils-rome', () => {
  it('should export functions', async () => {
    expect(typeof parseActivities).toEqual('function');
    // await parseActivities();
  });
});
