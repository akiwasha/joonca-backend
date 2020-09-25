import type {ObjectId} from 'mongodb';
import type {Document, ISODate} from '../../../core-missions/src/typings';

export type Worker = Document & {
  bankAccount: {iban: string};
};
