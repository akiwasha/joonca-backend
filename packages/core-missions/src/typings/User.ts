import type {ObjectId} from 'mongodb';
import type {Document, ISODate, Worker, Client} from './';

export type User = Document & {
  username: string;
  worker: Worker;
  client: Client;
};
