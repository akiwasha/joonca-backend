import {forwardGeocode, forwardGeocodePlace} from './../../src';

describe('@joonca/utils-auth', () => {
  it('should export functions', () => {
    expect(typeof forwardGeocode).toEqual('function');
    expect(typeof forwardGeocodePlace).toEqual('function');
  });
});
