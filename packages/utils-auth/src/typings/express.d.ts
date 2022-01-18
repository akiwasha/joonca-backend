/* eslint-disable @typescript-eslint/no-unused-vars */
import type {ObjectId} from 'mongodb';

declare global {
  namespace Express {
    interface User {
      _id: ObjectId;
      client?: Record<string, unknown>;
      worker?: Record<string, unknown>;
      passwordExpiresAt?: Date;
    }
    interface Request {
      bypassAuth?: boolean;
    }
  }
}
