import {User} from '@joonca/typings';
import {Model, WithId} from '@mongozest/core';
import createError from 'http-errors';

export const AUTH_USER_PROJECTION = {
  _id: 1,
  _sid: 1,
  username: 1,
  email: 1,
  role: 1,
  isVerified: 1,
  isBlocked: 1,
  worker: 1
};

export const userLogInBehavior = (model: Model<User>): void => {
  const User = model;
  model.addStatics({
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
