import type {Document, FileRef} from '../utils';

export type OrganizationLegal = {
  name: string;
  form: string;
  number: string;
  sector: string;
};

export type OrganizationAddress = {
  firstLine: string;
  secondLine?: string;
  thirdLine?: string;
  postalCode: string;
  locality: string;
  country: string;
  contactName?: string;
};

export type Organization = Document & {
  name: string;
  description: string;
  avatar: FileRef;
  contactEmail: string;
  supportEmail: string;
  invoiceEmail: string;
  supportPhoneNumber: string;
  legal: OrganizationLegal;
  address: OrganizationAddress;
  applicationDeadlineWindow: number;
};
