import {DateLike} from 'src/utils';
import {UserRole} from '../User';
import {ExpenseStatus, ExpenseStatusHistoryItem} from './ExpenseReportStatusPlugin';

export type ExpenseItemStatusPluginProps = {
  status: ExpenseStatus;
  statusDate: Date;
  statusRole: UserRole;
  statusHistory: ExpenseStatusHistoryItem[];
  isApproved: boolean;
  isClosed: boolean;
  approvedAt?: DateLike;
};
