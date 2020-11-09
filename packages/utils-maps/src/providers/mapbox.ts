import createError from 'http-errors';
import MapboxClient from '@mapbox/mapbox-sdk';
import geocodingServiceFactory, {GeocodeFeature} from '@mapbox/mapbox-sdk/services/geocoding';
import {MAPBOX_API_TOKEN} from './../config/env';
import type {Place, GeoPoint} from '@joonca/typings';

export type MapboxGeocodeResult = GeocodeFeature;

export const client: MapboxClient = new MapboxClient({accessToken: MAPBOX_API_TOKEN});
export const geocodingService = geocodingServiceFactory(client);

export const getDerivedPlaceFromMapboxResult = (result: MapboxGeocodeResult, provider = 'mapbox'): Place => {
  const {id, address: streetNumber, place_name: name, context = [], geometry, text: route} = result;
  const place: Place = {
    id,
    name,
    streetNumber,
    route,
    postalCode: '',
    locality: '',
    country: '',
    location: geometry as GeoPoint,
    provider
  };
  return context.reduce<Place>((soFar: Place, value) => {
    const {id, text} = value;
    if (id.startsWith('country.')) {
      soFar.country = text; // eslint-disable-line no-param-reassign
    } else if (id.startsWith('place.')) {
      soFar.locality = text; // eslint-disable-line no-param-reassign
    } else if (id.startsWith('postcode.')) {
      soFar.postalCode = text; // eslint-disable-line no-param-reassign
    }
    return soFar;
  }, place);
};

export const mapboxForwardGeocode = async (query: string, options = {}): Promise<{results: MapboxGeocodeResult[]}> => {
  const proximity = [2.349014, 48.864716]; // Paris
  const request = geocodingService.forwardGeocode({
    query,
    mode: 'mapbox.places',
    countries: ['FR'],
    language: ['fr-FR'],
    types: ['address', 'poi'],
    proximity,
    ...options
  });
  const {body, statusCode} = await request.send();
  if (statusCode !== 200) {
    throw createError(statusCode, body);
  }
  return body;
};

export const mapboxForwardGeocodePlace = async (query: string, options = {}): Promise<Place | null> => {
  const {results = []} = await mapboxForwardGeocode(query, options);
  if (!results.length) {
    return null;
  }
  const place = getDerivedPlaceFromMapboxResult(results[0], 'mapbox');
  // d({query, place});
  return {...place, query};
};
