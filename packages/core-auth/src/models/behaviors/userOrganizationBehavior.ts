import log, {chalkString} from '@joonca/utils-logger';
import assert from 'assert';
import createError from 'http-errors';
import {pick} from 'lodash';
import {ObjectId} from 'mongodb';

const ORGANIZATION_SET_FIELDS = ['avatar', 'name', 'legal', 'address', 'contactEmail', 'invoiceEmail'];
const ORGANIZATION_UNSET_FIELDS = ['avatar'];

export default function userOrganizationBehavior<Tchema>(model: Model) {
  const User = model;

  model.addStatics({
    updateOrganization: async (update: UpdateQuery<TSchema>, organizationId: ObjectId, userId: ObjectId) => {
      const Organization = model.otherModel('Organization');
      assert(userId, 'Missing required `userId`');
      log.info(`User with id=${chalkString(userId.toHexString())} is updating its organization`);
      // Sanitize update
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
      const projection = updatedKeys.reduce(
        (soFar, key) => {
          soFar[key] = 1;
          return soFar;
        },
        {_sid: 1}
      );
      // const projection = updatedKeys.reduce(
      //   (soFar, key) => {
      //     const rootKey = key.split('.')[0];
      //     assert(WORKER_PROJECTION[rootKey] === 1, `Unexpected projection root key="${rootKey}"`);
      //     soFar[rootKey] = 1;
      //     return soFar;
      //   },
      //   {_sid: 1}
      // );

      const {value: updatedOrganization} = await Organization.findOneAndUpdate(
        {_id: organizationId, ownedBy: userId},
        sanitizedUpdate,
        {
          returnOriginal: false,
          projection
        }
      );
      delete updatedOrganization._id;
      // d({updatedOrganization});
      return updatedOrganization;
    }
  });
}
