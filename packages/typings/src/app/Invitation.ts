import {Document, ForeignRef} from '../utils';
import {Organization} from './Organization';
import {User} from './User';
import {Worker} from './Worker';

export type Invitation = Document & {
  organization: ForeignRef<Organization>;
  user?: ForeignRef<User>;
  worker?: ForeignRef<Worker>;
  email?: string;
  invitationCount?: number;
};
