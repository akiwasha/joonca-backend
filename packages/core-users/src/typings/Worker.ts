import type {ObjectId} from 'mongodb';
import type {Document, ISODate} from '.';

export type Worker = Document & {
  bankAccount: {iban: string};
};
