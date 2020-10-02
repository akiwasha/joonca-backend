import type {Organization, User, Worker} from '@joonca/core-users/src/typings';
import type {Enrollment, Mission} from 'src/typings';
import type {DateLike, Document, ObjectId} from 'src/typings/utils';

export type InvoiceItem = {
  amount: number;
  description: string;
  fullDescription: string;
  isDraft: boolean;
  quantity: number;
  taxPercent: number;
  totalAmount: number;
  totalAmountIncludingTaxes: number;
};

export type InvoiceData = {
  enrollment: Partial<Enrollment>;
  mission: Partial<Mission>;
  organization: Partial<Organization>;
  user: Partial<User>;
  worker: Partial<Worker>;
  locals: Record<string, string | number>;
};

export type Invoice = Document & {
  enrollment: ObjectId;
  mission: ObjectId;
  organization: ObjectId;
  position: ObjectId;
  user: ObjectId;
  worker: ObjectId;
  timesheet: ObjectId;

  isDraft: boolean;
  isPaid: boolean;

  number: string;
  date: DateLike;
  amount: number;
  amountExcludingTaxes: number;
  taxPercent: number;
  taxAmount: number;
  periodStartAt?: DateLike;
  periodEndAt?: DateLike;
  paidAt?: DateLike;
  description: string;

  items: InvoiceItem[];
  data: InvoiceData;
  file?: string;

  provider: 'joonca' | 'ivalis';
  providerId: string;
};
