import type {Organization, User} from 'src/app';
import type {Document, ForeignRef} from 'src/utils';

export type Client = Document & {
  user: ForeignRef<User>;
  organization?: ForeignRef<Organization>;
  nationality?: string;
  gender?: string;
  hasAcceptedTerms?: boolean;
  hasAcceptedPrivacy?: boolean;
};
