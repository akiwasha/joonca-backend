import type {Document} from 'src/utils';

export type Organization = Document & {
  name: string;
  description: string;
  avatar: File;
  contactEmail: string;
  supportEmail: string;
  invoiceEmail: string;
  supportPhoneNumber: string;
  legal: {
    name: string;
    form: string;
    number: string;
    sector: string;
  };
  address: {
    firstLine: string;
    secondLine: string;
    postalCode: string;
    locality: string;
    country: string;
  };
};
