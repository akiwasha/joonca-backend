import type {
  Enrollment,
  InvoiceStatusPluginProps,
  Mission,
  OrderForm,
  Organization,
  Position,
  Timesheet,
  User,
  Worker
} from './';
import type {DateLike, Document, ForeignRef} from '../utils';

export type InvoiceItem = {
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

export type InvoiceExtraLine = {
  id: string;
  label: string;
  quantity: number;
  price: number;
  vatApplicable: boolean;
  taxPercent?: number;
  taxAmount?: number;
  totalAmount?: number;
  totalAmountIncludingTaxes?: number;
};

export type InvoiceData = {
  enrollment: Partial<Enrollment>;
  mission: Partial<Mission>;
  organization: Partial<Organization>;
  user: Partial<User>;
  worker: Partial<Worker>;
  locals: Record<string, string | number>;
};

export type Invoice = Document &
  InvoiceStatusPluginProps & {
    enrollment: ForeignRef<Enrollment>;
    orderForm: ForeignRef<OrderForm>;
    mission: ForeignRef<Mission>;
    organization: ForeignRef<Organization>;
    position: ForeignRef<Position>;
    timesheet: ForeignRef<Timesheet>;
    user: ForeignRef<User>;
    worker: ForeignRef<Worker>;
    amount: number;
    amountExcludingTaxes: number;
    customer?: {_sid: string; name: string};
    data: InvoiceData;
    date: DateLike;
    description: string;
    file?: string;
    isClosed: boolean;
    isDraft: boolean;
    isPaid: boolean;
    items: InvoiceItem[];
    invoiceExtraLines: InvoiceExtraLine[];
    number: string;
    customNumber: string; //custom invoice number given by the worker
    paidAt?: DateLike;
    periodEndsAt?: DateLike;
    periodStartsAt?: DateLike;
    provider: 'joonca' | 'ivalis';
    providerId: string;
    taxPercent: number;
    taxAmount: number;
    totalAmountIncludingTaxes: number;
    vatCollector: boolean;
  };
