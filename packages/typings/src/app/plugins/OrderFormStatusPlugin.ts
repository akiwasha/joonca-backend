import {ForeignRef} from 'src/utils';
import {User, UserRole} from '../';

export type OrderFormOpenedStatus = 'draft' | 'submitted';
export type OrderFormClosedStatus = 'acknowledged' | 'cancelled' | 'terminated';
export type OrderFormStatus = OrderFormOpenedStatus | OrderFormClosedStatus;

export type OrderFormStatusHistoryItem = {
  status: OrderFormStatus;
  date: Date;
  role: UserRole;
  user: ForeignRef<User>;
};

export type OrderFormStatusPluginProps = {
  status?: OrderFormStatus;
  statusDate?: Date;
  statusHistory?: OrderFormStatusHistoryItem[];
  statusRole?: UserRole;
  statusBy?: ForeignRef<User>;
  isDraft?: boolean;
  isClosed?: boolean;
  isPaid?: boolean;
  paidAt?: Date;
};
