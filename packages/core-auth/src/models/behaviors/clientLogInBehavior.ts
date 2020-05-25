import createError from 'http-errors';
import {Request} from 'express';
// import {Session} from 'express-session';
// import {Long, Decimal128 as Decimal} from 'mongodb';

// const randomBytesAsync = promisify(randomBytes);
// d((await randomBytesAsync(2)).readInt16LE());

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

export default function userLogInBehavior(model) {
  const User = model;
  model.addStatics({
    serializeIntoSession: (user: object) => user._id.toString(),
    deserializeFromSession: async (serializedUser: string, session?: Request.Session) => {
      const user = await User.findById(serializedUser, {
        projection: AUTH_USER_PROJECTION
      });
      if (!user) {
        if (session) {
          session.destroy();
        }
        throw createError(440, `Failed to deserialize user ${serializedUser} from session`);
      }
      return user;
    }
  });
}
