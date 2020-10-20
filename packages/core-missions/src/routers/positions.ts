import type {Position} from '@joonca/typings';
import {requireAdminUser} from '@joonca/utils-auth';
import {MongoInterface} from '@mongozest/core';
import createResource from '@mongozest/resource';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import {throttle} from 'lodash';
import {PUBLIC_POSITIONS_PROJECTION, PUBLIC_POSITIONS_THROTTLE} from 'src/config/api';
import {defaultPlugins} from './plugins';

const router = createRouter();
export default router;

const findThrottledPublicPositions = throttle(async (db: MongoInterface) => {
  const Position = db.model<Position>('Position');
  const positions = await Position.find({isDraft: false}, {projection: PUBLIC_POSITIONS_PROJECTION});
  return positions;
}, PUBLIC_POSITIONS_THROTTLE);

router.get(
  '/public/positions',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const positions = await findThrottledPublicPositions(db);
    res.json(positions);
  })
);

createResource('Position', {
  router,
  middleware: requireAdminUser,
  plugins: defaultPlugins
}).build();
