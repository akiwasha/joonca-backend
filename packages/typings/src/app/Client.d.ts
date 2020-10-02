import type {Document, ForeignRef} from 'src/utils';
import type {User} from 'src/app';

export type Client = Document & {
  user: ForeignRef<User>;
};
