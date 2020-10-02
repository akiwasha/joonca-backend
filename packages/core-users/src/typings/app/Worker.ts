import type {Document} from 'src/typings/utils';

export type Worker = Document & {
  bankAccount: {iban: string};
};
