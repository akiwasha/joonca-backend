import type {User, UserRole} from 'src/app';
import type {DateLike, ForeignRef} from 'src/utils';

export type ApplicationWorkerStatus = 'applying' | 'pending' | 'withdrawn' | 'confirmed' | 'terminated';
export type ApplicationClientStatus =
  | 'pending'
  | 'accepted'
  | 'rejected'
  | 'scheduled'
  | 'queued'
  | 'cancelled'
  | 'terminated';
export type ApplicationStatus = ApplicationWorkerStatus | ApplicationClientStatus;

export type ApplicationStatusHistoryItem = {
  status: ApplicationWorkerStatus | ApplicationClientStatus;
  role: UserRole;
  date: DateLike;
  user: ForeignRef<User>;
};

export type ApplicationStatusPluginProps = {
  status?: ApplicationStatus;
  statusDate?: Date;
  statusRole?: UserRole;
  clientStatus?: ApplicationClientStatus;
  clientStatusDate?: DateLike;
  workerStatus?: ApplicationWorkerStatus;
  workerStatusDate?: DateLike;
  statusHistory?: ApplicationStatusHistoryItem[];
  isClosed?: boolean;
};
