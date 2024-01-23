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
  resource.pre('deleteDocument', async (operation) => {
    const req: Request = operation.get('request');
    const {client} = req.user;
    if (!client) {
      throw createError(400);
    }
    if (!client!.organization) {
      throw createError(400);
    }

    const {mongo: db} = req.app.locals;
    const Mission = db.model('Mission');
    const Application = db.model('Application');

    const mission = await Mission.findBySid(req.params._id, {projection: {_id: 1, status: 1}});
    if (!mission) {
      throw createError(404);
    }
    if (['incompletedraft', 'draft'].includes(mission.status)) {
      return;
    }
    if (['published', 'scheduled', 'started', 'elapsed', 'terminated', 'cancelled'].includes(mission.status)) {
      const count = await Application.countDocuments({mission: mission._id});
      if (count === 0) {
        return;
      }
      throw createError(405, `Mission has applications and must be cancelled`);
    }
    throw createError(405, `Unhandled mission status=${mission.status}`);
  });
};
