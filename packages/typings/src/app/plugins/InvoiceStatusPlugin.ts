import type {User, UserRole} from '../';
import type {ForeignRef} from '../../utils';

export type InvoiceOpenedStatus = 'draft' | 'submitted' | 'payable' | 'paid';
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
  isDraft?: boolean;
  isClosed?: boolean;
  isPaid?: boolean;
  paidAt?: Date;
};
