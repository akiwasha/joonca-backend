import {Document, ForeignRef} from '../utils';
import {Organization, OrganizationAddress} from './Organization';

export type Customer = Document & {
  organization: ForeignRef<Organization>;
  name: string;
  address: OrganizationAddress;
};
