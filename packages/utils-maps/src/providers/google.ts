// @docs https://developers.google.com/maps/documentation/geocoding/overview?hl=en_US
// @todo https://developers.google.com/places/web-service/search

import type {Place} from '@joonca/typings';
import got from 'got';
import {get} from 'lodash';
import {GOOGLE_API_KEY} from '../config/env';

const CENTER_COORDINATES = [2.349014, 48.864716]; // Paris

export type GoogleGeocoderStatus = google.maps.GeocoderStatus;
export type GoogleGeocodeResult = google.maps.GeocoderResult;
export type GoogleGeocoderAddressComponent = google.maps.GeocoderAddressComponent;

const client = got.extend({
  prefixUrl: 'https://maps.googleapis.com/maps/api',
  responseType: 'json',
  searchParams: {
    key: GOOGLE_API_KEY
  },
  hooks: {}
});

const toComponentsSearchParams = (props: Record<string, string>): string =>
  Object.keys(props).reduce<string>((soFar, key) => {
    return soFar ? `${soFar}|${key}:${props[key]}` : `${key}:${props[key]}`;
  }, '');

const getComponentValue = (
  components: GoogleGeocoderAddressComponent[],
  type: string,
  key: keyof GoogleGeocoderAddressComponent = 'long_name'
): string => {
  const component = components.find(({types}) => types.includes(type));
  const value = component ? component[key] : '';
  return Array.isArray(value) ? value.join(', ') : value;
};
export const getDerivedPlaceFromGoogleResult = (result: GoogleGeocodeResult, provider = 'google'): Place => {
  const {place_id: id, formatted_address: name, address_components: components, geometry} = result;
  const place: Place = {
    id,
    name,
    streetNumber: getComponentValue(components, 'street_number'),
    route: getComponentValue(components, 'route'),
    postalCode: getComponentValue(components, 'postal_code'),
    locality: getComponentValue(components, 'locality'),
    country: getComponentValue(components, 'country'),
    location: {
      type: 'Point',
      coordinates: [
        get(geometry, 'location.lng', CENTER_COORDINATES[0]),
        get(geometry, 'location.lat', CENTER_COORDINATES[1])
      ]
    },
    provider
  };
  return place;
};

export const googleForwardGeocode = async (query: string, options = {}): Promise<GoogleGeocodeResult[]> => {
  const region = 'fr'; // Region biasing
  const components = {country: 'FR'}; // Component filtering
  const searchParams = {address: query, region, components: toComponentsSearchParams(components), ...options};
  const {body} = await client.get<{
    status: GoogleGeocoderStatus;
    results: GoogleGeocodeResult[];
    error_message?: string;
  }>('geocode/json', {
    searchParams
  });
  const {status = '', results = [], error_message = ''} = body;
  if (status !== 'OK') {
    throw new Error(`${status}: ${error_message}`);
  }
  return results;
};

// Geocode first result
export const googleForwardGeocodePlace = async (query: string, options = {}): Promise<Place | null> => {
  const results = await googleForwardGeocode(query, options);
  if (!results.length) {
    return null;
  }
  const place = getDerivedPlaceFromGoogleResult(results[0], 'google');
  // d({query, place});
  return {...place, query};
};
