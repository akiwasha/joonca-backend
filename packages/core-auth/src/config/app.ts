// @docs http://www.passportjs.org/docs/configure/

import passport from 'passport';
import {Application} from 'express';

import LocalStrategy from './../strategies/local';

export default (app: Application) => {
  /*
    // Initialize session store
  const redisStore = new RedisStore({
    client: app.$redis
  });
  app.use(session({
    store: redisStore,
    secret: 'ad9dee460a6e2cda6207a482a2966df44667095b',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: config.debug ? 31536e6 : 864e5
    }
  }));
  */

  // Initialize passport
  app.use(passport.initialize());
  // Add support for sessions
  app.use(passport.session());
  // Add auth strategies
  passport.use(new LocalStrategy(app.locals));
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
};
