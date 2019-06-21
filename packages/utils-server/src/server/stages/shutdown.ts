import createError from 'http-errors';
import errorToSlack from 'express-error-slack';
import express from 'express';
import {MongoError} from 'mongodb';
import {chalk, inspect} from '@joonca/utils-logger';
import * as Sentry from '@sentry/node';

import {IS_TEST, SLACK_WEBHOOK_URL} from '../../config/env';

import {Application, Request, Response, NextFunction, ErrorRequestHandler} from 'express';
import {AppConfig} from '..';

export default (app: Application, {rootDir}: AppConfig) => {
  const {log} = app.locals;
  // Serve static files as a last resort
  // @docs https://expressjs.com/en/starter/static-files.html
  const publicDir = rootDir ? `${rootDir}/public` : 'public';
  app.use(express.static(publicDir));
  // Throw a 404 as a final request handler
  app.use((req, res, next) => {
    next(createError(404, `Cannot ${req.method} ${req.url}`));
  });
  if (!IS_TEST) {
    // Enable sentry error reporting
    app.use(Sentry.Handlers.errorHandler());
  }
  // Enable slack error reporting
  if (SLACK_WEBHOOK_URL) {
    app.use(
      errorToSlack({
        webhookUri: SLACK_WEBHOOK_URL,
        skip: (err: any, req: Request, res: Response) => {
          return err.status && err.status < 500;
        }
      })
    );
  }
  // Convert MongoError to HttpErrors
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    const isMongoError = err instanceof MongoError || err.name === 'MongoError';
    if (isMongoError) {
      // Validation error
      if (err.code === 121) {
        next(createError(422, err.message));
        return;
      }
      // Duplicate key errors
      const {errmsg = ''} = err;
      if (errmsg.startsWith('E11000')) {
        next(createError(409, err.message));
        return;
      }
      next(createError(400, err.message));
      return;
    }
    next(err);
  });
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    const status = err.status || 500;
    const message = err.message || 'Error';
    if (status === 500) {
      log.error('[%d] %s - %s: %s\n', status, req.url, err.name, err.message, err.stack);
    } else {
      log.warn(
        '[%d] %s - %s: %s\n',
        status,
        req.url,
        err.name,
        err.message,
        err.stack
          ? err.stack
              .split('\n')
              .slice(1, 2)
              .join('\n')
          : ''
      );
      log.trace('[%d] %s - %s: %s\n', status, req.url, err.name, err.message, err.stack);
    }
    // log.debug(`${chalk.cyan(req.method)} ${req.url} ${inspect(req.body)}`);
    log.trace('Shutdown - %s %s - %d %s', req.method, req.url, status, err.name);
    res.status(status);
    if (req.accepts('json')) {
      res.send({error: message});
    } else if (req.accepts('html')) {
      res.send(`<p>${message}</p>`);
      // res.sendfile('404.html', {url: req.url});
    } else {
      res.type('txt').send(message);
    }
  });
};
