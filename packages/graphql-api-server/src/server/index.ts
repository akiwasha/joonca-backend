import express, {Application} from 'express';
import appoloServer from './apollo';

// import express from 'express';
import log from '@core/utils-logger';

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
    // Apply apollo middleware
    appoloServer.applyMiddleware({app: this.app});
  }

  private static bootstrap(app: Application) {}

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
