import createError from 'http-errors';
import {Strategy, AuthenticateOptions} from 'passport';
import {Request} from 'express';
// import {mapValues, pickBy, toString} from 'lodash';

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

const API_KEY_REGEXP = /^ApiKey (.+)$/;
const MASTER_KEYS_MAP: {[s: string]: string} = {
  'iHLHSin04VrMhu7pj1F6O2Xz6qdCkmglLkuFArEP+3E=': '5c6ee2069e30849e2332c70e', // joonca
  '4fo0364IgcAvLx2cIaix8+ZXVowI3i7HlC4VyH8o8HE=': '5c4aef9c75c66311f02ea992' // ivalis
};
const MASTER_KEYS = Object.keys(MASTER_KEYS_MAP);

const USER_PROJECTION = {username: 1, password: 1, isBlocked: 1, isVerified: 1, passwordExpiresAt: 1};

export default class ApiKeyStrategy extends Strategy {
  name = 'api-key';
  mongo: any;
  constructor({mongo}) {
    super();
    this.mongo = mongo;
  }
  authenticate(req: Request, options: AuthenticateOptions) {
    this.authenticateAsync(req, options)
      .then(this.success)
      .catch(this.error);
  }
  async authenticateAsync(req: Request, options: AuthenticateOptions) {
    // d({options});
    const User = this.mongo.model('User');
    const {authorization = ''} = req.headers;
    const apiKeyMatches = authorization.match(API_KEY_REGEXP);
    if (!apiKeyMatches) {
      throw createError(401, 'Invalid Api-Key');
    }
    const [, apiKey] = apiKeyMatches;
    if (!MASTER_KEYS.includes(apiKey)) {
      throw createError(401, 'Invalid Api-Key');
    }
    const userId = MASTER_KEYS_MAP[apiKey];
    const deserializedUser = await User.deserializeFromSession(userId, req.session);
    // @ts-ignore
    req._passport._currentStrategy = this.name;
    return deserializedUser;
  }
}

// export default class ApiKeyStrategy extends Strategy {
//   name = 'apikey';
//   constructor({db}) {
//     super();
//     this.$db = db;
//   }
//   authenticate(req, options) {
//     const {authorization} = req.headers;
//     if (!authorization || !/^Apikey +/.test(authorization)) {
//       this.error(createError(401, 'Missing token'));
//       return;
//     }
//     const secretKey = authorization.split('Apikey ')[1];

//     const ApiKey = this.$db.model('ApiKey');
//     const User = this.$db.model('User');
//     ApiKey.findOne({
//       isBlocked: false,
//       secretKeys: {
//         $elemMatch: {
//           key: secretKey,
//           isBlocked: false,
//           $or: [
//             {exp: {$exists: false}},
//             {exp: {$gte: new Date()}}
//           ]
//         }
//       }
//     })
//       .populate({path: 'grantedControllers.role', model: 'Role'})
//       .populate({path: 'grantedControllers.children.role', model: 'Role'})
//       .then((apiKey) => {
//         if (!apiKey) throw new Error('Bad api key');
//         req.apiKey = apiKey;
//         return User.findById(apiKey.createdBy);
//       })
//       .then((user) => {
//         if (!user) {
//           throw new Error('Invalid user');
//         }
//         req.user = user;
//         req.isApiKey = true;
//         return user;
//       })
//       .then((user) => {
//         this.success(user, {message: 'OK'});
//       })
//       .catch((err) => {
//         this.error(createError(401, err.message));
//       });
//   }
// }
