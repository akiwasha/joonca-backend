import createError from 'http-errors';
import {Strategy} from 'passport';
import {Request} from 'express';
import {mapValues, pickBy, toString} from 'lodash';

// class AsyncStrategy extends Strategy {
//   constructor() {
//     super();
//     const authenticate = this.authenticate.bind(this);
//     this.authenticate = (req: Request, options) => {
//       return authenticate(req, options)
//         .then(this.success)
//         .catch(this.error);
//     };
//     d('this.constructor.name', this.constructor.name);
//     d('this.constructor.authenticate', this.authenticate);
//   }
// }

const toStringWithoutSpaces = (value: any) => toString(value).replace(/\s/g, '');
export const USER_PROJECTION = {username: 1, password: 1, isBlocked: 1, isVerified: 1, passwordExpiresAt: 1};

export default class LocalStrategy extends Strategy {
  name = 'local';
  mongo: any;
  constructor({mongo}) {
    super();
    this.mongo = mongo;
  }
  authenticate(req: Request, options) {
    this.authenticateAsync(req, options).then(this.success).catch(this.error);
  }
  async authenticateAsync(req: Request, options) {
    const {username, email, password} = req.body;
    const filter = pickBy(mapValues({username, email}, toStringWithoutSpaces), Boolean);
    if (!Object.keys(filter).length) {
      throw createError(400, 'Missing credentials');
    }
    const User = this.mongo.model('User');
    const user = await User.findOne(filter, {
      projection: USER_PROJECTION
    });
    if (!user) {
      throw createError(401, 'Invalid credentials');
    }
    if (user.isBlocked) {
      throw createError(403, 'User inactive');
    }
    const passwordIsValid = await User.verifyPassword(password, user.password);
    if (!passwordIsValid) {
      throw createError(401, 'Invalid credentials');
    }
    if (!user.isVerified) {
      // await User.updateOne(filter, {
      //   $set: {isVerified: true}
      // });
      throw createError(401, 'Requires verification');
    }
    // if (user.passwordExpiresAt && user.passwordExpiresAt < Date.now()) {
    //   throw createError(403, 'Password expired');
    // }
    const deserializedUser = await User.deserializeFromSession(user._id.toString(), req.session);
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
