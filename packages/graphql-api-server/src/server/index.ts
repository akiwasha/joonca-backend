/// <reference types="mongodb" />

import express from 'express';
import appoloServer from './apollo';

// types
import {Application} from 'express';

// import express from 'express';
import log from '@joonca/utils-logger';

export default class Server {
  app: Application;

  public static create(): Server {
    return new Server();
  }

  public constructor() {
    this.app = express();
    // Regular routers
    this.app.use(this.router);
    // Apply apollo middleware
    appoloServer.applyMiddleware({app: this.app});
  }

  async bootstrap() {
    d('bootstrap');
    const db = await resolveMongoDatabase('joonca');
    const collection = db.collection('users');
    const docs = await collection.insertMany([{a: 1}, {a: 2}, {a: 3}]);
    d({docs});
  }

  private get router() {
    const router = express.Router();

    router.get('/', (req, res) => {
      log.info('found %j', {url: req.url, ip: req.ip, headers: req.headers, body: req.body});
      res.json({
        time: +new Date(),
        method: req.method,
        url: req.url,
        query: req.query,
        headers: req.headers,
        // file: req.file,
        body: req.body,
        ip: req.ip
      });
    });

    router.get('/api', (req, res) => {
      res.json({
        message: 'I am a server route and can also be hot reloaded too!'
      });
    });

    router.get('/throw', (req, res) => {
      throw new Error('damn3!');
    });

    return router;
  }
}
