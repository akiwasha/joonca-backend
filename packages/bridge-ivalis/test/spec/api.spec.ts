import {fetchApiAccount, fetchNotifications} from './../../src/api/ivalis';

jest.mock('src/api/ivalis');

describe('@joonca/bridge-ivalis ~ api', () => {
  it('should export functions', async () => {
    expect(typeof fetchApiAccount).toEqual('function');
  });
  describe('fetchApiAccount', () => {
    it('should return 200', async () => {
      const res = await fetchApiAccount();
      expect(Object.keys(res)).toMatchSnapshot();
    });
  });
  describe('fetchNotifications', () => {
    it('should return 200', async () => {
      const res = await fetchNotifications();
      expect(Object.keys(res)).toMatchSnapshot();
    });
  });
});
