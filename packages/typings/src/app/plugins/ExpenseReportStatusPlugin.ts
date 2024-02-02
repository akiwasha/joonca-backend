import {DateLike, ForeignRef, ObjectId} from 'src/utils';
import {UserRole, User} from '../User';

export type ExpenseStatus = 'submitted' | 'approved' | 'rejected'; //si un item n'est pas validé -> rejected, si tous les items sont validés -> approved

export type ExpenseStatusHistoryItem = {
  status: ExpenseStatus;
  date: Date;
  role: UserRole;
  user: ForeignRef<User>;
};

export type ExpenseReportStatusPluginProps = {
  status: ExpenseStatus;
  statusHistory: ExpenseStatusHistoryItem[];
  isApproved: boolean;
  isClosed: boolean;
  approvedAt: DateLike;
};
