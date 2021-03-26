/* eslint-disable @typescript-eslint/no-unused-vars */
import 'express';
import {ObjectId} from 'mongodb';
import {Client, Worker, Populated, User as JooncaUser} from '@joonca/typings';

declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-interface
    interface User extends JooncaUser {
      client: Client;
      worker: Worker;
    }
    interface Request {
      bypassAuth?: boolean;
    }
  }
}
