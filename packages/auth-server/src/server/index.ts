import express from 'express';
import createError from 'http-errors';
import createMongo from '@mgcrea/mongozest';
import {createClient as createRedis} from 'redis';
import {promisify} from 'util';
import log from '@joonca/utils-logger';

import {name, version} from './../../package.json';
import applyStartupMiddlewares from './stages/startup';
import applyShutdownMiddlewares from './stages/shutdown';
import {MONGODB_URI, MONGODB_ROOT_PASSWORD, REDIS_URI, DB_NAME} from './../config/env';
import configs from './../config/app';
import routers from './../routers';
import models from './../models';

// @types
import {Application} from 'express';
export type AppConfig = {rootDir: string};

export default class App {
  public app: Application;
  public cfg: AppConfig;

  public static create(cfg: AppConfig): App {
    return new App(cfg);
  }

  constructor(cfg: AppConfig) {
    this.cfg = cfg;
    // Create dependencies
    this.app = express();
    const {locals} = this.app;
    // Link dependencies to locals
    const mongoOptions = MONGODB_ROOT_PASSWORD
      ? {
          ['auth.user']: 'root',
          ['auth.password']: MONGODB_ROOT_PASSWORD
        }
      : {};
    locals.mongo = createMongo(MONGODB_URI, mongoOptions);
    const redis = createRedis(REDIS_URI);
    const quit = redis.quit;
    redis.quit = promisify(quit).bind(redis);
    locals.redis = redis;
    locals.start = this.start.bind(this);
    // Bootstrap express app
    this.bootstrap();
  }

  private bootstrap() {
    const {app, cfg} = this;
    // Startup middlewares
    applyStartupMiddlewares(app, cfg);
    // External startup middlewares
    Object.keys(configs).forEach(key => configs[key](app, cfg));
    // App routers
    app.use(this.router);
    Object.keys(routers).forEach(key => app.use(routers[key]));
    // Startup middlewares
    applyShutdownMiddlewares(app, cfg);
  }

  public async start({dbName = DB_NAME, dropDatabase = false} = {}) {
    const {app} = this;
    const {mongo} = app.locals;
    // Initialize database connection
    app.locals.db = await mongo.connect(dbName);
    // Drop database once connected if asked
    if (dropDatabase) {
      log.warn(`🚨 Droping database "${dbName}"...`);
      await app.locals.db.dropDatabase();
    }
    // Load database models
    await mongo.loadModels(models);
  }

  private get router() {
    const router = express.Router();
    router.get('/', (req, res) => {
      res.json({name, endpoints: {healthz: '/healthz', version: '/versio2n2'}});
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
