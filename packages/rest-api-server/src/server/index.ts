import express from 'express';
import bodyParser from 'body-parser';

import {routers, models} from '@joonca/core-users';

// import express from 'express';
import log from '@joonca/utils-logger';

// @types
import {Application} from 'express';

export default class App {
  public app: Application;

  public static create(): App {
    return new App();
  }

  constructor() {
    // Create expressjs application
    this.app = express();
    // Bootstrap middlewares
    App.bootstrap(this.app);
    // Regular routers
    this.app.use(this.router);
    // App routers
    Object.keys(routers).forEach(key => this.app.use(routers[key]));
  }

  private static bootstrap(app: Application) {
    // Populate `req.body` with the parsed querystring with qs
    app.use(bodyParser.urlencoded({extended: true}));
    // Populate `req.body` with the parsed body, or an empty object ({}) if there was no body to parse
    app.use(bodyParser.json({limit: '16mb'}));
    // Populate `req.body` for custom upload
    app.use(
      bodyParser.raw({
        limit: '16mb',
        type: ['image/*', 'video/*', 'audio/*', 'application/octet-stream']
      })
    );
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
