import {Document, ForeignRef} from '../utils';
import {Organization} from './Organization';
import {User} from './User';

export type InvitationStatus = 'pending' | 'accepted' | 'declined';

export type Invitation = Document & {
  organization: ForeignRef<Organization>;
  user?: ForeignRef<User>;
  email: string;
  status: InvitationStatus;
};
