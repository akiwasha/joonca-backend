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
    d('DeviceStrategy.authenticateAsync');
    const {phoneNumber, device} = req.body;
    const User = this.mongo.model('User');
    const user = await User.findOne(
      {phoneNumber},
      {
        projection: {username: 1, password: 1, isBlocked: 1, isVerified: 1, passwordExpiresAt: 1, devices: 1},
        populate: {devices: 1}
      }
    );
    if (!user) {
      throw createError(401, 'Invalid credentials');
    }
    d({phoneNumber, device, user});
    throw createError(401, 'Invalid credentials');
    // const passwordIsValid = await User.verifyPassword(password, user.password);
    // if (!passwordIsValid) {
    //   throw createError(401, 'Invalid credentials');
    // }
    // if (!user.isVerified) {
    //   throw createError(401, 'Requires verification');
    // }
    // if (user.isBlocked) {
    //   throw createError(403, 'User inactive');
    // }
    // if (user.passwordExpiresAt > 0 && user.passwordExpiresAt < Date.now()) {
    //   throw createError(403, 'Password expired');
    // }
    // const deserializedUser = await User.deserializeFromSession(user._id.toString());
    // return deserializedUser;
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
