import type {Organization, User} from './';
import type {Document, ForeignRef} from '../utils';

export type Client = Document & {
  user: ForeignRef<User>;
  organization?: ForeignRef<Organization>;
  nationality?: string;
  gender?: string;
  hasAcceptedTerms?: boolean;
  hasAcceptedTermsAt?: Date;
  hasAcceptedPrivacy?: boolean;
  hasAcceptedPrivacyAt?: Date;
};
