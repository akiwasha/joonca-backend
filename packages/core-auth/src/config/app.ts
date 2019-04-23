// @docs http://www.passportjs.org/docs/configure/

import log, {chalk, inspect} from '@joonca/utils-logger';
import assert from 'assert';
import passport from 'passport';
import session from 'express-session';
import connectRedis from 'connect-redis';
import LocalStrategy from './../strategies/local';
import DeviceStrategy from './../strategies/device';
import ApiKeyStrategy from './../strategies/api-key';
import authenticateMiddleware from './../middlewares/authenticate';
import {deviceTrackingMiddleware, sessionMiddlewareConditions} from './../utils/session';
import {IS_PROD, EXPRESS_COOKIE_DOMAIN, EXPRESS_SESSION_SECRET} from './env';

// @types
import {Application} from 'express';

const RedisStore = connectRedis(session);

export default (app: Application) => {
  // Initialize session store
  assert(app.locals.redis);
  app.locals.sessionStore = new RedisStore({
    client: app.locals.redis
  });
  app.use(
    sessionMiddlewareConditions(
      session({
        store: app.locals.sessionStore,
        secret: EXPRESS_SESSION_SECRET,
        resave: false, // Forces the session to be saved back to the session store
        saveUninitialized: false, // Forces a session that is "uninitialized" to be saved to the store
        cookie: {
          secure: IS_PROD,
          maxAge: 864e5, // 1 day
          ...(EXPRESS_COOKIE_DOMAIN ? {domain: EXPRESS_COOKIE_DOMAIN} : {})
        }
      })
    )
  );
  // Disabled X-Powered-By header
  app.disable('x-powered-by');
  // Initialize passport
  app.use(passport.initialize());
  // Add support for sessions
  app.use(passport.session());
  // Add auth strategies
  passport.use(new LocalStrategy(app.locals));
  passport.use(new DeviceStrategy(app.locals));
  passport.use(new ApiKeyStrategy(app.locals));
  // LogIn related serialization
  passport.serializeUser((user, done) => {
    const User = app.locals.mongo.model('User');
    try {
      const serializedUser = User.serializeIntoSession(user);
      done(null, serializedUser);
    } catch (err) {
      done(err);
    }
  });
  passport.deserializeUser(async (serializedUser, done) => {
    const User = app.locals.mongo.model('User');
    try {
      const deserializedUser = await User.deserializeFromSession(serializedUser);
      done(null, deserializedUser);
    } catch (err) {
      // @NOTE required to clear session on error
      done(null, false);
    }
  });
  // Stateless auth
  app.use(authenticateMiddleware);
  // Add devices tracking in session
  app.use(deviceTrackingMiddleware);
  // Debug request
  app.use((req, res, next) => {
    log.debug(`${chalk.cyan(req.method)} ${req.url} ${inspect(req.body)}`);
    next();
  });
};
