import {DateLike, Document, ForeignRef} from '../utils';
import {Enrollment, Mission, Organization, Position, Timesheet, User, Worker} from './';

export type OrderFormItem = {
  amount: number;
  description: string;
  fullDescription: string;
  isDraft: boolean;
  quantity: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  totalAmountIncludingTaxes: number;
};

export type OrderFormData = {
  enrollment: Partial<Enrollment>;
  mission: Partial<Mission>;
  organization: Partial<Organization>;
  user: Partial<User>;
  worker: Partial<Worker>;
  locals: Record<string, string | number>;
};

export type OrderForm = Document & {
  enrollment: ForeignRef<Enrollment>;
  mission: ForeignRef<Mission>;
  organization: ForeignRef<Organization>;
  position: ForeignRef<Position>;
  timesheet?: ForeignRef<Timesheet>;
  user: ForeignRef<User>;
  worker: ForeignRef<Worker>;
  amount: number;
  amountExcludingTaxes: number;
  data: OrderFormData;
  date: DateLike;
  description: string;
  file?: string;
  isClosed: boolean;
  isDraft: boolean;
  items: OrderFormItem[];
  number: string;
  periodEndsAt?: DateLike;
  periodStartsAt?: DateLike;
  provider: 'joonca' | 'ivalis';
  providerId: string;
  taxPercent: number;
  taxAmount: number;
  totalAmountIncludingTaxes: number;
  vatCollector: boolean;
};
