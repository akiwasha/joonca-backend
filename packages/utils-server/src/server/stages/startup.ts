import bodyParser from 'body-parser';
import cors from 'cors';
import * as Sentry from '@sentry/node';
import {IS_TEST, NODE_ENV, RELEASE_NAME, EXPRESS_CORS_ORIGIN, EXPRESS_TRUST_PROXY} from '../../config/env';
// @types
import {Application} from 'express';
import {AppConfig} from '..';
import {chalk, inspect} from '@joonca/utils-logger';

const IGNORED_REQUEST_URLS = ['/healthz'];

export default (app: Application, cfg: AppConfig) => {
  const {log} = app.locals;
  // Enable sentry error reporting
  // @docs https://docs.sentry.io/platforms/node/express/
  if (!IS_TEST) {
    Sentry.init({
      release: RELEASE_NAME,
      environment: NODE_ENV,
      dsn: 'https://ae6b5e6ac10d4d99bdea5d2e99a51ded@sentry.io/1385333'
    });
    app.use(Sentry.Handlers.requestHandler());
  }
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
  // Enable Cross Origin Resource Sharing
  app.use(
    cors({
      origin: EXPRESS_CORS_ORIGIN,
      credentials: true
    })
  );
  // Enable pretty JSON output
  app.set('json spaces', 2);
  // Support being behind a proyx
  // @docs https://expressjs.com/en/guide/behind-proxies.html
  app.set('trust proxy', EXPRESS_TRUST_PROXY);
  // Debug requests
  app.use((req, res, next) => {
    if (IGNORED_REQUEST_URLS.includes(req.url)) {
      next();
      return;
    }
    log.debug(`${chalk.cyan(req.method)} ${req.url} ${inspect(req.body)}`);
    next();
  });
};
