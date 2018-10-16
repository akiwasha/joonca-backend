import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import {ObjectId} from 'mongodb';
// import {Long, Decimal128 as Decimal} from 'mongodb';

const router = createRouter();
export default router;

// router.get('/users', async (req, res) => {
//   const {db} = req.app.locals;
//   const users = await db
//     .collection('users')
//     .find()
//     .toArray();
//   res.json(users);
// });

router.post(
  '/workers/signUp',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    // const User = db.model('User');
    const User = db.model('User');
    const createdUser = await User.signUp(req.body, 'worker');
    res.json(createdUser);
  })
);

router.post(
  '/workers/confirmSignUp',
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const User = db.model('User');
    const {_id, validationCode} = req.body;
    const createdUser = await User.confirmSignUp(new ObjectId(_id), Number(validationCode));
    res.json(createdUser);
  })
);

router.post('/workers/confirmSignUp', async (req, res) => {
  const {mongo: db} = req.app.locals;

  // const longValue = Long(1787);
  // const decimalValue = Decimal.fromString('27.8892836');
  d({body: req.body});
  const user = await db.collection('User').insertOne(req.body);
  res.json(user);
});

router.get('/me', (req, res) => {
  res.json({foo: 'bar', ...req.query});
});

router.post('/me', (req, res) => {
  res.json({foo: 'bar', ...req.query});
});

/*
 Query: {
    movie: async (_source, { id }, { dataSources }) => {
      return dataSources.moviesAPI.getMovie(id);
    },
    mostViewedMovies: async (_source, _args, { dataSources }) => {
      return dataSources.moviesAPI.getMostViewedMovies();
    },
    favorites: async (_source, _args, { dataSources }) => {
      return dataSources.personalizationAPI.getFavorites();
    },
  },
*/

/*
import {Router} from 'express';
import restify from 'express-restify';
import {omit} from 'lodash';
import {utils as activitiesUtils} from '@carlipa/col-core-activities';

import log from '~/utils/log';
import {getVpn, getAvatar, uploadAvatar, blockUser, getCommonUsers} from './helpers/users';
import {getSettings, replaceSettings, updateSettings} from './helpers/user-settings';
import {resetPassword, checkPasswordToken, changeLostPassword, changeLdapPassword} from './helpers/user-password';
import * as hooks from './hooks/users';

const router = new Router();
export default router;

const db = req => req.$db;

router.get('/me', (req, res) => {
  if (req.apiKey) {
    res.json(omit(req.apiKey, 'secretKeys'));
    return;
  }
  // Refresh token for the user authenticated
  const Provider = db(req).model('Provider');
  Provider.findById(req.user.provider, 'name type privateKey').then(provider => {
    provider.signJwtAsync(req.user.id).then(token => {
      const user = req.user.toObject();
      user.provider = omit(provider.toObject(), 'privateKey');
      user.token = token;
      res.json(user);
    });
  });
});
router.patch('/me', (req, res, next) => {
  req.url = `/users/${req.user.id}`;
  next('route');
});
router.post('/me/ldappassword', changeLdapPassword);
router.get('/me/*', (req, res, next) => {
  req.url = req.url.replace(/^\/me/, `/users/${req.user.id}`);
  next('route');
});

router.get('/common/users', getCommonUsers);
router.post('/users/:userId/block', blockUser);

router.get('/users/:userId/avatar', getAvatar);
router.get('/users/:userId/vpn', getVpn);
router.post('/users/:userId/avatar/upload', uploadAvatar);

router.get('/users/:userId/settings', getSettings);
router.post('/users/:userId/settings', replaceSettings);
router.patch('/users/:userId/settings', updateSettings);

router.post('/users/:userId/password/initialize', resetPassword('initialize'));
router.post('/users/:userId/password/expire', resetPassword('expire'));
router.post('/users/password/lost', resetPassword('lost'));
router.post('/users/password/checktoken', checkPasswordToken);
router.post('/users/password/new', changeLostPassword);

restify.serve(router, 'User', {db, log, ...hooks});
restify.serve(router, 'User', {db, log, base: '/teams/:team', ...hooks});

// Activities
activitiesUtils.serve(router, '/users/:user');
*/
