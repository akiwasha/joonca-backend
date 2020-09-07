/* eslint-disable @typescript-eslint/no-unused-vars */
import 'express';
import {ObjectId} from 'mongodb';

declare global {
  namespace Express {
    interface User {
      _id: ObjectId;
      client?: Record<string, unknown>
      worker?: Record<string, unknown>
    }
    interface Request {
      bypassAuth?: boolean;
    }
  }
}
