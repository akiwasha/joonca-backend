import {ExpenseStatus, ExpenseStatusHistoryItem} from './ExpenseReportStatusPlugin';

export type ExpenseItemStatusPluginProps = {
  status: ExpenseStatus;
  statusHistory: ExpenseStatusHistoryItem[];
};
