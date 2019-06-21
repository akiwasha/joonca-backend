import express from 'express';
import createError from 'http-errors';
import createMongo from '@mgcrea/mongozest';
import {createClient as createRedis} from 'redis';
import {promisify} from 'util';
import baseLog, {Logger} from '@joonca/utils-logger';

import applyStartupMiddlewares from './stages/startup';
import applyShutdownMiddlewares from './stages/shutdown';
import {IS_PROD, MONGODB_URI, MONGODB_ROOT_PASSWORD, REDIS_URI, REDIS_PASSWORD, DB_NAME} from './../config/env';

// @types
import {Application, Router, Handler} from 'express';
import {Model} from '@mgcrea/mongozest';

export interface AppConfig {
  name: string;
  version: string;
  rootDir: string;
  routers?: {[s: string]: Router};
  models?: {[s: string]: any};
  stages?: {startup?: {[s: string]: Handler}; shutdown?: {[s: string]: Handler}};
  log?: Logger;
}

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
    // Use locals to store database refs
    const mongoOptions = MONGODB_ROOT_PASSWORD
      ? {
          auth: {user: 'root', password: MONGODB_ROOT_PASSWORD}
        }
      : {};
    locals.mongo = createMongo(MONGODB_URI, mongoOptions);
    const redisOptions = REDIS_PASSWORD
      ? {
          password: REDIS_PASSWORD
        }
      : {};
    const redis = createRedis(REDIS_URI, redisOptions);
    const quit = redis.quit;
    redis.quit = promisify(quit).bind(redis);
    locals.redis = redis;
    locals.start = this.start.bind(this);
    locals.log = cfg.log || baseLog;
    // Bootstrap express app
    this.bootstrap();
  }

  private bootstrap() {
    const {app, cfg} = this;
    const {routers, stages = {}} = cfg;
    // Startup middlewares
    applyStartupMiddlewares(app, cfg);
    // External startup middlewares
    if (stages.startup) {
      Object.keys(stages.startup).forEach(key => {
        stages.startup[key](app, cfg);
      });
    }
    // App routers
    app.use(this.router);
    if (routers) {
      Object.keys(routers).forEach(key => app.use(routers[key]));
    }
    // Shutdown middlewares
    applyShutdownMiddlewares(app, cfg);
  }

  public async start({dbName = DB_NAME, dropDatabase = false} = {}) {
    const {app, cfg} = this;
    const {mongo, redis, log} = app.locals;
    const {models} = cfg;
    // Initialize database connections
    app.locals.db = await mongo.connect(dbName);
    if (!redis.connected) {
      throw new Error(`Redis client failed to connect to server [${REDIS_URI}]`);
    }
    // Drop database once connected if asked
    if (!IS_PROD && dropDatabase) {
      log.warn(`🚨 Droping database "${dbName}"...`);
      await app.locals.db.dropDatabase();
    }
    // Load database models
    if (models) {
      await mongo.loadModels(models);
    }
  }

  private get router() {
    const {name, version} = this.cfg;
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

export const createServer = App.create;
