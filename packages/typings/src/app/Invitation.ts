import {Document, ForeignRef} from '../utils';
import {Organization} from './Organization';
import {User} from './User';
import {Worker} from './Worker';

export type Invitation = Document & {
  organization: ForeignRef<Organization>;
  user?: Pick<User, '_id' | '_sid' | 'firstName' | 'lastName' | 'phoneNumber' | 'isBlocked' | 'avatar'>;
  worker?: Pick<Worker, '_id' | '_sid' | 'gender' | 'nationality'>;
  email?: string;
};
