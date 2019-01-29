import bodyParser from 'body-parser';
import cors from 'cors';
import {EXPRESS_CORS_ORIGIN, EXPRESS_TRUST_PROXY} from '../../config/env';
// @types
import {Application} from 'express';
import {AppConfig} from '..';

export default (app: Application, cfg: AppConfig) => {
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
};
