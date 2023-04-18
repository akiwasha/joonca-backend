import createError from 'http-errors';
import {Strategy, AuthenticateOptions} from 'passport';
import {Request} from 'express';

const API_KEY_REGEXP = /^ApiKey (.+)$/;

export default class ApiKeyStrategy extends Strategy {
  name = 'api-key';
  mongo: any;
  constructor({mongo}) {
    super();
    this.mongo = mongo;
  }
  authenticate(req: Request, options: AuthenticateOptions) {
    this.authenticateAsync(req, options).then(this.success).catch(this.error);
  }
  async authenticateAsync(req: Request, options: AuthenticateOptions) {
    const User = this.mongo.model('User');
    const ApiKey = this.mongo.model('ApiKey');
    const {authorization = ''} = req.headers;
    const apiKeyMatches = authorization.match(API_KEY_REGEXP);
    if (!apiKeyMatches) {
      throw createError(401, 'Invalid Api-Key');
    }
    const [, apiKey] = apiKeyMatches;
    const foundApiKey = await ApiKey.findOne({key: apiKey});
    if (!foundApiKey) {
      throw createError(401, 'Invalid Api-Key');
    }
    const userId = foundApiKey.user;
    const deserializedUser = await User.deserializeFromSession(userId, req.session);
    // @ts-ignore
    req._passport._currentStrategy = this.name;
    return deserializedUser;
  }
}
