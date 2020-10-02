import type {Document} from 'src/typings/utils';

export type Organization = Document & {
  name: string;
  description: string;
  avatar: File;
  contactEmail: string;
  supportEmail: string;
  invoiceEmail: string;
  supportPhoneNumber: string;
};
