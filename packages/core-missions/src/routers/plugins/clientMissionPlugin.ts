import type {Mission} from '@joonca/typings';
import {Resource} from '@mongozest/resource';
import {Request} from 'express';
import createError from 'http-errors';
import {difference} from 'lodash';
import log, {chalkString, chalkStringArray} from 'src/utils/logger';

export const MISSION_CREATE_VALID_KEYS = [
  'channel',
  'customerId',
  'customPosition',
  'dateSlots',
  'designation',
  'displayCustomer',
  'educationLevel',
  'estimatedFlexibleHours',
  'experienceLevel',
  'hasFlexibleHours',
  'hasMultipleDates',
  'headCount',
  'internalDetails',
  'internalReference',
  'internalTitle',
  'invoiceExtraLines',
  'isCustomPosition',
  'isPerformedForCustomer',
  'languageLevels',
  'meetingTimeMinutes',
  'meetingUrl',
  'nomenclature',
  'isRemote',
  'place',
  'placeDetails',
  'placePrivacy',
  'planningColor',
  'positionDetails',
  'privateDetails',
  'publicDetails',
  'salary',
  'salaryType',
  'scheduleDetails',
  'supportEmail',
  'supportPhoneNumber',
  'visibility',
  'weekDays'
];

export const clientMissionPlugin = (resource: Resource<Mission>): void => {
  resource.pre('postCollection', async (operation) => {
    const req: Request = operation.get('request');
    const {mongo: db} = req.app.locals;
    const {_id: userId, client} = req.user!;
    const Client = db.model('Client');
    if (!client || !client.organization) {
      throw createError(400);
    }
    const canClientCreateMissions = await Client.canClientCreateMissions(userId);
    if (!canClientCreateMissions) {
      throw createError(403, "Ce compte n'est pas autorisé à créer des missions");
    }
    const bodyKeys = Object.keys(req.body);
    // d(req.body);
    const forbiddenKeys = difference(bodyKeys, MISSION_CREATE_VALID_KEYS);
    if (forbiddenKeys.length) {
      // d({forbiddenKeys});
      log.warn(
        `User with id=${chalkString(userId)} is trying to save forbidden keys=${chalkStringArray(forbiddenKeys)}`
      );
      throw createError(400);
    }
  });
};
