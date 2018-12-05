import {inspect} from 'util';
import express from 'express';
import createMongoInterface, {ObjectId} from '@mgcrea/mongozest';
require('debug-utils').default();

import * as fixtures from './fixtures';

interface TestAppOptions {
  routers: express.Router[];
}

const createTestApp = ({routers = []}: TestAppOptions) => {
  const app = express();
  app.use(express.json());
  // Mock auth middleware
  app.use((req, res, next) => {
    if (req.query.$user) {
      req.user = {_id: new ObjectId(req.query.$user)};
    }
    next();
  });
  routers.forEach(router => app.use(router));
  // Test breakdown middleware
  app.use((err, req, res, next) => {
    if (true || !err.status || err.status === 500) {
      console.log(inspect(err, {compact: true, colors: true, depth: Infinity, breakLength: Infinity}));
    }
    // if (err.name === 'MongoError' && err.code === 121) {
    //   res.status(422).end();
    //   return;
    // }
    res.status(err.status || 500).end();
  });

  const mongo = createMongoInterface();
  app.locals.mongo = mongo;
  app.locals.getFixture = (model: string) => fixtures[model.toLowerCase()];
  app.locals.insertFixture = async (model: string, payload = {}) => {
    const operation = await mongo.model(model).insertOne({...app.locals.getFixture(model), ...payload});
    return operation.ops[0];
  };

  return app;
};

export {createTestApp};
