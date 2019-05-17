import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import createResource from '@mongozest/express-resource';
import {requireUser} from '@joonca/utils-auth';

import {PUBLIC_POSITIONS_PROJECTION} from 'src/config/api';
import defaultPlugins from './plugins/defaultPlugins';

const router = createRouter();
export default router;

router.get(
  '/public/positions',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const Position = db.model('Position');
    const positions = await Position.find({isDraft: false}, {projection: PUBLIC_POSITIONS_PROJECTION});
    res.json(positions);
  })
);

createResource('Position', {
  router,
  middleware: requireUser({role: 'admin', isBlocked: false}),
  plugins: defaultPlugins
}).build();
