import type {ObjectId} from 'mongodb';
import type {Document, ISODate} from './';

export type User = Document & {
  username: string;
  worker: ObjectId;
};
