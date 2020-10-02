import type {Document, ForeignRef} from 'src/typings/utils';
import type {User} from 'src/typings';

export type Client = Document & {
  user: ForeignRef<User>;
};
