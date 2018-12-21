// @docs http://www.passportjs.org/docs/configure/

import assert from 'assert';
import passport from 'passport';
import session from 'express-session';
import connectRedis from 'connect-redis';
import LocalStrategy from './../strategies/local';
import DeviceStrategy from './../strategies/device';
import {deviceTrackingMiddleware} from './../utils/session';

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
    session({
      store: app.locals.sessionStore,
      secret: 'a8baa4abfd42cd2b1b454b50086eca99f572056f',
      resave: false, // Forces the session to be saved back to the session store
      saveUninitialized: false,
      cookie: {
        secure: false,
        // domain:'.yourdomain.com',
        maxAge: 864e5 // 1 day
      }
    })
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
      done(err);
    }
  });
  // Add devices tracking in session
  app.use(deviceTrackingMiddleware);
};
