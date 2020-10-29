import type {Mission} from '@joonca/typings';
import {Resource} from '@mongozest/resource';
import {Request} from 'express';
import createError from 'http-errors';
import {isEmpty} from 'lodash';

export const clientOrganizationPlugin = (resource: Resource<Mission>): void => {
  resource.pre('filter', (operation) => {
    const req = operation.get('request');
    const {client} = req.user;
    if (!client || !client.organization) {
      throw createError(400);
    }
    const filter = operation.get('filter');
    const nextFilter = !isEmpty(filter)
      ? {$and: [filter, {organization: client.organization}]}
      : {organization: client.organization};
    // d('clientOrganizationPlugin', {prevFilter: filter, nextFilter});
    operation.set('filter', nextFilter);
  });
  resource.pre('postCollection', (operation) => {
    const req: Request = operation.get('request');
    const {client} = req.user;
    if (!client || !client.organization) {
      throw createError(400);
    }
    const document = operation.get('document');
    Object.assign(document, {organization: client.organization});
  });
  resource.pre('deleteCollection', () => {
    throw createError(405);
  });
  resource.pre('patchCollection', () => {
    throw createError(405);
  });
  resource.pre('deleteDocument', (operation) => {
    const req: Request = operation.get('request');
    const {client} = req.user;
    if (!client) {
      throw createError(400);
    }
    if (!client!.organization) {
      throw createError(400);
    }
    throw createError(405);
    // @TODO
  });
};
