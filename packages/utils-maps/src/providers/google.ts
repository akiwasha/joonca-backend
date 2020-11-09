// @docs https://developers.google.com/maps/documentation/geocoding/overview?hl=en_US
// @todo https://developers.google.com/places/web-service/search

import type {Place} from '@joonca/typings';
import got from 'got';
import {get} from 'lodash';
import {GOOGLE_API_KEY} from '../config/env';

const CENTER_COORDINATES = [2.349014, 48.864716]; // Paris

export type GoogleGeocoderStatus = google.maps.GeocoderStatus;
export type GoogleGeocoderResult = google.maps.GeocoderResult;
export type GoogleGeocoderAddressComponent = google.maps.GeocoderAddressComponent;
export type GooglePlaceResult = google.maps.places.PlaceResult;
export type GooglePlacesServiceStatus = google.maps.places.PlacesServiceStatus;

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
export const getDerivedPlaceFromGeocoderResult = (result: GoogleGeocoderResult, provider = 'google'): Place => {
  const {place_id: id, formatted_address: address, address_components: components, geometry} = result;
  const place: Place = {
    id,
    address,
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

export const googleForwardGeocode = async (query: string, options = {}): Promise<GoogleGeocoderResult[]> => {
  const region = 'fr'; // Region biasing
  const components = {country: 'FR'}; // Component filtering
  const searchParams = {
    address: query,
    region,
    language: 'fr',
    components: toComponentsSearchParams(components),
    ...options
  };
  const {body} = await client.get<{
    status: GoogleGeocoderStatus;
    results: GoogleGeocoderResult[];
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
  const place = getDerivedPlaceFromGeocoderResult(results[0], 'google');
  // d({query, place});
  return {...place, query};
};

// Places

export const getDerivedPlaceFromPlaceResult = (result: GooglePlaceResult, provider = 'google'): Partial<Place> => {
  const {place_id: id, name, formatted_address: address, geometry} = result;
  const place: Partial<Place> = {
    id,
    name,
    address,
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

export const googlePlaceSearchRequest = async (query: string, options = {}): Promise<GooglePlaceResult[]> => {
  const region = 'fr'; // Region biasing
  const searchParams = {
    input: query,
    inputtype: 'textquery',
    fields: 'formatted_address',
    language: 'fr',
    region,
    ...options
  };
  const {body} = await client.get<{
    status: GooglePlacesServiceStatus;
    results: GooglePlaceResult[];
    error_message?: string;
  }>('place/textsearch/json', {
    searchParams
  });
  const {status = '', results = [], error_message = ''} = body;
  if (status !== 'OK') {
    throw new Error(`${status}: ${error_message}`);
  }
  return results;
};

//maps.googleapis.com/maps/api/place/findplacefromtext/json?input=Museum%20of%20Contemporary%20Art%20Australia&inputtype=textquery&fields=photos,formatted_address,name,rating,opening_hours,geometry&key=YOUR_API_KEY

// Geocode first result
export const googlePlaceSearch = async (query: string, options = {}): Promise<Partial<Place> | null> => {
  const results = await googlePlaceSearchRequest(query, options);
  if (!results.length) {
    return null;
  }
  const place = getDerivedPlaceFromPlaceResult(results[0], 'google');
  return {...place, query};
};

export const googleCombinedSearch = async (query: string, options = {}): Promise<Place | null> => {
  const place = await googleForwardGeocodePlace(query, options);
  if (!place) {
    return null;
  }
  const placeSearchResult = await googlePlaceSearch(query, options);
  if (placeSearchResult) {
    const {name, address, location} = placeSearchResult;
    Object.assign(place, {name, address, location});
  }
  // d({query, place});
  return {...place, query};
};
