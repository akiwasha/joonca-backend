import type {Document, ForeignRef} from 'src/typings/utils';
import type {Worker, Client} from 'src/typings';

export type User = Document & {
  username: string;
  worker?: ForeignRef<Worker>;
  client?: ForeignRef<Client>;
};
