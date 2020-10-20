import type {Mission} from '@joonca/typings';
import {Resource} from '@mongozest/resource';
import {Request} from 'express';
import createError from 'http-errors';
import {pick} from 'lodash';

const MISSION_CREATE_VALID_FIELDS = [
  'educationLevel',
  'experienceLevel',
  'hasFlexibleHours',
  'hasMultipleDates',
  'headCount',
  'internalDetails',
  'internalReference',
  'internalTitle',
  'languageLevels',
  'meetingTimeMinutes',
  'place',
  'placeDetails',
  'placePrivacy',
  'positionDetails',
  'privateDetails',
  'publicDetails',
  'salary',
  'salaryType',
  'scheduleDetails',
  'supportEmail',
  'supportPhoneNumber'
];

export const clientMissionPlugin = (resource: Resource<Mission>): void => {
  resource.pre('postCollection', (operation, document) => {
    const req: Request = operation.get('request');
    const {client} = req.user;
    if (!client || !client.organization) {
      throw createError(400);
    }
    const prevDocument = operation.has('document') ? operation.get('document') : document;
    operation.set('document', {...pick(prevDocument, MISSION_CREATE_VALID_FIELDS), organization: client.organization});
  });
};
