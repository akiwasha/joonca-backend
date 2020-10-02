import type {Document, ForeignRef} from 'src/utils';
import type {Worker, Client} from 'src/app';

export type UserRole = 'admin' | 'worker' | 'user';

export type User = Document & {
  avatar?: string;
  username: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  worker?: ForeignRef<Worker>;
  client?: ForeignRef<Client>;
};
