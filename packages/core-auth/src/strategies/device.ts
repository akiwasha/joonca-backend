import createError from 'http-errors';
import {Strategy} from 'passport';
import {Request} from 'express';
import {satisfies} from 'semver';
import {includesObjectId} from '@mgcrea/mongozest';
import log from 'src/utils/logger';

const DEVICE_PROJECTION = {_sid: 1, application: 1};
const USER_PROJECTION = {username: 1, password: 1, isBlocked: 1, isVerified: 1, passwordExpiresAt: 1, devices: 1};
const VALID_SEMVER = '>=1.2.18'; // '1.x || >=2.5.0 || 5.0.0 - 7.2.3'

export default class DeviceStrategy extends Strategy {
  name = 'device';
  mongo: any;
  constructor({mongo}) {
    super();
    this.mongo = mongo;
  }
  authenticate(req: Request, options) {
    this.authenticateAsync(req, options)
      .then(this.success)
      .catch(this.error);
  }
  async authenticateAsync(req: Request, options) {
    const {username, device: udid} = req.body;
    const User = this.mongo.model('User');
    const Device = this.mongo.model('Device');
    const device = await Device.findOne({udid}, {projection: DEVICE_PROJECTION});
    if (!device || !username) {
      throw createError(401, 'Invalid credentials');
    }
    const {version} = device.application;
    if (!satisfies(version, VALID_SEMVER)) {
      throw createError(
        406,
        `Your mobile application version (${version}) is too old, please upgrade to ${VALID_SEMVER} and retry`
      );
    }
    const filter = {username};
    let user = await User.findOne(filter, {
      projection: USER_PROJECTION
    });
    if (!user) {
      log.warn(`Creating new user with username="${username}" from device="${udid}"`);
      user = await User.signUpWorker(
        {
          username,
          phoneNumber: username
        },
        'worker'
      );
      await User.attachDevice(user._id, device._id);
      throw createError(401, 'Requires verification');
    } else if (!Array.isArray(user.devices) || !includesObjectId(user.devices, device._id)) {
      log.warn(`Attaching new device="${udid}" to username="${username}" `);
      await User.attachDevice(user._id, device._id);
      throw createError(401, 'Requires verification');
    }
    if (user.isBlocked) {
      throw createError(403, 'User inactive');
    }
    if (!user.isVerified) {
      throw createError(401, 'Requires verification');
    }
    const deserializedUser = await User.deserializeFromSession(user._id.toString(), req.session);
    log.info(`Successful device login from ip="${req.ip}" with username="${username}"`);
    // @ts-ignore
    req._passport._currentStrategy = this.name;
    return deserializedUser;
  }
}

/*

import Promise from 'bluebird';
import jwt from 'jsonwebtoken';

Promise.promisifyAll(jwt);

const isDebug = process.env.NODE_ENV === 'development';

export default function jwtPlugin(schema) {
  schema.methods.signJwtAsync = function signTokenAsync(userId) {
    const algorithm = 'RS256';
    const expiresIn = isDebug ? 31536e3 : 864e2;
    const subject = userId;
    return jwt.signAsync({}, this.privateKey, {expiresIn, algorithm, subject});
  };
  schema.methods.verifyJwtAsync = function verifyTokenAsync(token) {
    return jwt.verifyAsync(token, this.publicKey);
  };
}

*/
