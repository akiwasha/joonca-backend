import type {ObjectId} from 'mongodb';
import type {Document, ISODate, Worker} from './';

export type User = Document & {
  username: string;
  worker: Worker;
};
