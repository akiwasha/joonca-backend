import express from 'express';
import createError from 'http-errors';
import createMongo, {Interface} from '@mgcrea/mongodb-leaf';
import log from '@joonca/utils-logger';

import applyStartupMiddlewares from './stages/startup';
import applyShutdownMiddlewares from './stages/shutdown';
import {MONGODB_URI} from './../config/env';
import routers from './../routers';
import models from './../models';
import {name, version} from './../../package.json';

// @types
import {Application} from 'express';

const DB_NAME = 'joonca';

export default class App {
  public app: Application;

  public static create(): App {
    return new App();
  }

  constructor() {
    // Create dependencies
    this.app = express();
    // Link dependencies to locals
    this.app.locals.mongo = createMongo(MONGODB_URI);
    this.app.locals.start = this.start.bind(this);
    // Bootstrap express app
    this.bootstrap();
  }

  private bootstrap() {
    const {app} = this;
    // Startup middlewares
    applyStartupMiddlewares(app);
    // App routers
    app.use(this.router);
    Object.keys(routers).forEach(key => app.use(routers[key]));
    // Startup middlewares
    applyShutdownMiddlewares(app);
  }

  public async start({dbName = DB_NAME, dropDatabase = false} = {}) {
    const {app} = this;
    const {mongo} = app.locals;
    // Initialize database connection
    app.locals.db = await mongo.connect(dbName);
    // Drop database once connected if asked
    if (dropDatabase) {
      await app.locals.db.dropDatabase();
    }
    // Load database models
    await mongo.loadModels(models);
  }

  private get router() {
    const router = express.Router();
    router.get('/', (req, res) => {
      res.json({name, endpoints: {healthz: '/healthz', version: '/version'}});
    });
    router.get('/healthz', async (req, res) => {
      const {db} = req.app.locals;
      const {ok} = await db.stats();
      res.status(ok === 1 ? 200 : 500);
      res.json({ok});
    });
    router.get('/version', (req, res) => {
      res.json({name, version});
    });
    router.get('/404', (req, res) => {
      throw createError(404);
    });
    router.get('/500', (req, res) => {
      throw createError(500);
    });
    return router;
  }
}
