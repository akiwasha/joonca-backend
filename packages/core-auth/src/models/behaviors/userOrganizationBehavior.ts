import type {Organization} from '@joonca/typings';
import log, {chalkString} from '@joonca/utils-logger';
import {Model, WriteableUpdateQuery} from '@mongozest/core';
import assert from 'assert';
import to from 'await-to-js';
import createError from 'http-errors';
import {get, pick} from 'lodash';
import {FindOneAndReplaceOption, ObjectId} from 'mongodb';
import {HTTPError} from 'got';
import {getSiretDetails} from '@joonca/core-users/src/utils/sirene';

const castAsMongoUpdate = <T>(payload: Record<string, unknown>): WriteableUpdateQuery<T> => {
  const isOperatorUpdate = Object.keys(payload).some((key) => key.startsWith('$'));
  const update: WriteableUpdateQuery<T> = isOperatorUpdate ? payload : {$set: payload};
  return update;
};

const ORGANIZATION_SET_FIELDS = [
  'avatar',
  'name',
  'description',
  'legal.name',
  // 'legal.number',
  'legal.form',
  'legal.sector',
  'address',
  'contactEmail',
  'invoiceEmail',
  'applicationDeadlineWindow'
];
const ORGANIZATION_UNSET_FIELDS = ['avatar'];

export const userOrganizationBehavior = (model: Model<Organization>): void => {
  model.addStatics({
    updateOrganization: async (
      payload: WriteableUpdateQuery<Organization>,
      organizationId: ObjectId,
      userId: ObjectId
    ) => {
      const Organization = model.otherModel('Organization');
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating its organization`);
      // Sanitize update
      const update = castAsMongoUpdate<Organization>(payload);
      const sanitizedUpdate = pick(update, ['$set', '$unset']);
      if (!Object.keys(update).length) {
        throw createError(400, 'Invalid update operators');
      }
      const updatedKeys = [];
      if (sanitizedUpdate.$set) {
        sanitizedUpdate.$set = pick(sanitizedUpdate.$set, ORGANIZATION_SET_FIELDS);
        updatedKeys.push(...Object.keys(sanitizedUpdate.$set));
      }
      if (sanitizedUpdate.$unset) {
        sanitizedUpdate.$unset = pick(sanitizedUpdate.$unset, ORGANIZATION_UNSET_FIELDS);
        updatedKeys.push(...Object.keys(sanitizedUpdate.$unset));
      }
      if (!updatedKeys.length) {
        throw createError(400, 'Invalid update keys');
      }

      // Filter projection to given update
      const projection = updatedKeys.reduce<NonNullable<FindOneAndReplaceOption<Organization>['projection']>>(
        (soFar, key) => {
          soFar[key] = 1;
          return soFar;
        },
        {_sid: 1}
      );

      const [err, result] = await to(
        Organization.findOneAndUpdate({_id: organizationId}, sanitizedUpdate, {
          returnOriginal: false,
          projection
        })
      );
      if (err) {
        log.debug(err);
        throw createError(400);
      }

      delete result!.value!._id;
      return result!.value!;
    },
    // Get every siret linked to a given siren
    getLegalEntityDetails: async (siren: string) => {
      const [siretErr, siretDetails] = await to(getSiretDetails(siren));
      if (siretErr) {
        if (!(siretErr instanceof HTTPError)) {
          throw siretErr;
        }
        const {response} = siretErr;
        if (![403, 404].includes(response.statusCode)) {
          throw siretErr;
        }
        const errorType = 'INSEE_API_ERROR';
        if ([404].includes(response.statusCode)) {
          throw createError(404, errorType);
        }
        const {body} = response;
        const message = get(body, 'header.message', 'n/a');
        log.warn(`Failed to get siret number with error="${errorType}", message="${message}" with siren="${siren}"`);
        return {ok: 0, n: 1};
      }
      return siretDetails;
    }
  });
};
