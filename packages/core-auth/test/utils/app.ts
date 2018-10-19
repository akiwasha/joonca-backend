// @docs http://expressjs.com/en/4x/api.html#express

import {inspect} from 'util';
import express from 'express';
import passport from 'passport';
import createMongoInterface, {ObjectId} from '@mgcrea/mongodb-leaf';
require('debug-utils').default();

import * as fixtures from './fixtures';

import {Application} from 'express';

interface TestAppOptions {
  config: (app: Application) => void;
  routers: express.Router[];
}

const createTestApp = ({config, routers = []}: TestAppOptions) => {
  const app = express();
  // generic middlewares
  app.use(express.json());
  // database setup and injection
  const mongo = createMongoInterface();
  app.locals.mongo = mongo;
  // specific app configuration from package
  if (config) {
    config(app);
  }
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
    if (err.name === 'MongoError' && err.code === 121) {
      res.status(422).end();
      return;
    }
    res.status(err.status || 500).end();
  });

  app.locals.insertFixture = async (model: string, payload = {}) => {
    const defaults = fixtures[model];
    const {ops} = await mongo.model(model).insertOne({...defaults, ...payload});
    return ops[0];
  };

  return app;
};

export {createTestApp};
