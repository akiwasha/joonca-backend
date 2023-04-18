import type {User} from '.';
import type {Document, ForeignRef} from '../utils';

export type ApiKey = Document & {
  key: string;
  user: ForeignRef<User>;
};
