import type {User, UserRole} from 'src/app';
import type {ForeignRef} from 'src/utils';

export type InvoiceOpenedStatus = 'draft' | 'submitted' | 'paid';
export type InvoiceClosedStatus = 'acknowledged' | 'cancelled' | 'terminated';
export type InvoiceStatus = InvoiceOpenedStatus | InvoiceClosedStatus;

export type InvoiceStatusHistoryItem = {
  status: InvoiceStatus;
  date: Date;
  role: UserRole;
  user: ForeignRef<User>;
};

export type InvoiceStatusPluginProps = {
  status?: InvoiceStatus;
  statusDate?: Date;
  statusHistory?: InvoiceStatusHistoryItem[];
  statusRole?: UserRole;
  statusBy?: ForeignRef<User>;
  isClosed?: boolean;
  isPaid?: boolean;
  paidAt?: Date;
};
