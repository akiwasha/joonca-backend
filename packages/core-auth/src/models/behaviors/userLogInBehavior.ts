import {User} from '@joonca/typings';
import {Model, WithId} from '@mongozest/core';
import createError from 'http-errors';
import {pick} from 'lodash';

export interface UserLoginBehavior {
  sanitizeUser: (user: WithId<User>) => Partial<User>;
}

export const AUTH_USER_PROJECTION = {
  _id: 1,
  _sid: 1,
  username: 1,
  email: 1,
  role: 1,
  isVerified: 1,
  isBlocked: 1,
  passwordExpiresAt: 1,
  worker: 1
};

export const SAFE_USER_PROJECTION = {
  _sid: 1,
  avatar: 1,
  client: 1,
  createdAt: 1,
  email: 1,
  firstName: 1,
  isBlocked: 1,
  isVerified: 1,
  lastName: 1,
  role: 1,
  updatedAt: 1,
  username: 1,
  worker: 1
};

export const userLogInBehavior = (model: Model<User>): void => {
  const User = model;
  model.addStatics({
    sanitizeUser: (user: WithId<User>): Partial<User> => pick(user, Object.keys(SAFE_USER_PROJECTION)),
    serializeIntoSession: (user: WithId<User>) => user._id.toString(),
    deserializeFromSession: async (serializedUser: string, session?: Express.Session) => {
      const user = await User.findById(serializedUser, {
        projection: AUTH_USER_PROJECTION
      });
      if (!user) {
        if (session) {
          await new Promise((resolve, reject) => {
            session.destroy((err) => {
              err ? reject(err) : resolve();
            });
          });
        }
        throw createError(440, `Failed to deserialize user ${serializedUser} from session`);
      }
      return user;
    }
  });
};
