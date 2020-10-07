import type {User, UserRole} from 'src/app';
import type {ForeignRef} from 'src/utils';

export type TimesheetOpenedStatus = 'draft' | 'submitted' | 'corrected' | 'updated' | 'reverted';
export type TimesheetClosedStatus = 'validated' | 'terminated';
export type TimesheetStatus = TimesheetOpenedStatus | TimesheetClosedStatus;

export type TimesheetStatusHistoryItem = {
  status: TimesheetStatus;
  date: Date;
  role: UserRole;
  user: ForeignRef<User>;
};

export type TimesheetStatusPluginProps = {
  status?: TimesheetStatus;
  statusDate?: Date;
  statusRole?: UserRole;
  statusHistory?: TimesheetStatusHistoryItem[];
  isClosed?: boolean;
  isValidated?: boolean;
};
