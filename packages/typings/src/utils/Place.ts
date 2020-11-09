export {GeocodeFeature} from '@mapbox/mapbox-sdk/services/geocoding';

export type GeoPoint = {
  type: 'Point' | string;
  coordinates: [number, number];
  interpolated?: boolean;
  omitted?: boolean;
};
export type Place = {
  id?: string;
  name?: string;
  address: string;
  query?: string;
  streetNumber?: string;
  route?: string;
  postalCode: string;
  locality: string;
  country: string;
  location: GeoPoint;
  provider?: string;
};
