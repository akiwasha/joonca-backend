import type {DefaultSchema, ForeignRef, Mission} from '@joonca/typings';
import type {Request} from 'express';
import type {Resource} from '@mongozest/resource';
import createHttpError from 'http-errors';

const SID_REGEX = /^[a-z0-9\-_]{7,14}$/i;

export const resolveShortIdPlugin = <TSchema extends DefaultSchema & {mission: ForeignRef<Mission>}>(
  resource: Resource<TSchema>
): void => {
  resource.pre('getCollection', async (operation) => {
    const req: Request = operation.get('request');
    const {mongo: db} = req.app.locals;
    const filter = operation.get('filter');
    if (filter.$and && filter.$and.length) {
      if (filter.$and[0].mission && SID_REGEX.test(String(filter.$and[0].mission))) {
        const missionModel = db.model('Mission');
        const sid = filter.$and[0].mission;
        const id = await missionModel.lazyIdFromSid(sid);
        if (!id) {
          throw createHttpError(404);
        }
        filter.$and[0].mission = id;
      } else if (filter.$and[0].worker && SID_REGEX.test(String(filter.$and[0].worker))) {
        const workerModel = db.model('Worker');
        const sid = filter.$and[0].worker;
        const id = await workerModel.lazyIdFromSid(sid);
        if (!id) {
          throw createHttpError(404);
        }
        filter.$and[0].worker = id;
      }
    }
  });
};
