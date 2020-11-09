import {googleForwardGeocode, googleForwardGeocodePlace} from './../../src';

describe('@joonca/utils-auth', () => {
  it('should export functions', () => {
    expect(typeof googleForwardGeocode).toEqual('function');
    expect(typeof googleForwardGeocodePlace).toEqual('function');
  });
});
