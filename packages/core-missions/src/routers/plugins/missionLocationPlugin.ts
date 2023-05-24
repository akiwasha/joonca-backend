import {Mission, Place} from '@joonca/typings';
import {Resource} from '@mongozest/resource';
import {Request} from 'express';
import createError from 'http-errors';

export const missionLocationPlugin = (resource: Resource<Mission>): void => {
  resource.pre('postCollection', (operation) => {
    const req: Request = operation.get('request');
    checkIfPostRequestIsValid(req);
  });
  resource.pre('patchDocument', (operation) => {
    const req: Request = operation.get('request');
    checkIfPatchRequestIsValid(req);
  });
};

const checkIfPostRequestIsValid = (req: Request): void => {
  const {place, isRemote, placeDetails, placePrivacy} = req.body;

  if (!place && isRemote === undefined) {
    throw createError(400, 'There should be a place or isRemote fields included in the request');
  }

  if (!place && !isRemote) {
    throw createError(400, 'When isRemote is set to false, there should be a place field included in the request');
  }

  if (isRemote) {
    const rejectedFields = ['place', 'placeDetails', 'placePrivacy'];
    if ([place, placeDetails, placePrivacy].some((item) => item !== undefined)) {
      throw createError(
        400,
        `When isRemote is set to true, the following fields are not accepted: ${rejectedFields.join(', ')}.`
      );
    }
  }

  if (place) {
    checkMissingPlaceKeys(place);
    if (!placePrivacy) {
      throw createError(
        400,
        "When a place is set, there should also be a placePrivacy field (set to 'public' or 'private') included in the request"
      );
    }
  }
};

const checkIfPatchRequestIsValid = (req: Request): void => {
  const {place, isRemote, placeDetails, placePrivacy} = req.body;

  if (isRemote) {
    const rejectedFields = ['place', 'placeDetails', 'placePrivacy'];
    if ([place, placeDetails, placePrivacy].some((item) => item !== undefined)) {
      throw createError(
        400,
        `When isRemote is set to true, the following fields are not accepted: ${rejectedFields.join(', ')}.`
      );
    }
  }

  if (place) {
    checkMissingPlaceKeys(place);
    if (!placePrivacy) {
      throw createError(
        400,
        "When a place is set, there should also be a placePrivacy field (set to 'public' or 'private') included in the request"
      );
    }
  }
};

const checkMissingPlaceKeys = (place: Partial<Place>): void => {
  const requiredKeys = ['address', 'postalCode', 'locality', 'country', 'location'];
  const requiredLocationKeys = ['coordinates', 'type'];
  const objectKeys = Object.keys(place);
  const missingKeys = [];

  for (const key of requiredKeys) {
    //   for (let i = 0; i < requiredKeys.length; i++) {
    //     const key = requiredKeys[i];
    if (!objectKeys.includes(key)) {
      missingKeys.push(key);
    }

    if (key === 'location') {
      if (place.location) {
        const locationObjectKeys = Object.keys(place.location);
        for (const locationKey of requiredLocationKeys) {
          if (!locationObjectKeys.includes(locationKey)) {
            missingKeys.push(`location.${locationKey}`);
          }
        }
      }
    }
  }
  if (missingKeys.length > 0) {
    throw createError(400, `Missing the following keys in the place object: ${missingKeys.join(', ')}.`);
  }
};
