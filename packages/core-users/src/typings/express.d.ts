/* eslint-disable @typescript-eslint/no-unused-vars */
import 'express';
import {ObjectId} from 'mongodb';
import {User as JooncaUser} from '@joonca/typings';
declare global {
  namespace Express {
    interface User extends JooncaUser {
      _id: ObjectId;
    }
    interface Request {
      bypassAuth?: boolean;
    }
  }
}
