// @docs http://expressjs.com/en/4x/api.html#express

import {inspect, promisify} from 'util';
import express from 'express';
import {createClient as createRedis} from 'redis';
import createMongo, {ObjectId} from '@mgcrea/mongozest';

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
  const mongo = createMongo(process.env.MONGODB_URI || 'mongodb://mongo:27017');
  app.locals.mongo = mongo;
  const redis = createRedis(process.env.REDIS_URI || 'redis://redis:6379');
  const quit = redis.quit;
  redis.quit = promisify(quit).bind(redis);
  app.locals.redis = redis;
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
    const insert = {...defaults, ...payload};
    const {ops} = await mongo.model(model).insertOne(insert);
    return ops[0];
  };

  return app;
};

export {createTestApp};
