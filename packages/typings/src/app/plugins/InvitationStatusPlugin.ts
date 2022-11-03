import type {User, UserRole, Worker} from '../';
import type {DateLike, ForeignRef} from '../../utils';

export type InvitationWorkerStatus = 'pending' | 'accepted' | 'declined';
export type InvitationClientStatus = 'sent' | 'acceptedByWorker' | 'declinedByWorker';
export type InvitationStatus = InvitationWorkerStatus | InvitationClientStatus;

export type InvitationStatusHistoryItem = {
  status: InvitationStatus;
  role: UserRole;
  date: DateLike;
  user: ForeignRef<User>;
  worker: ForeignRef<Worker>;
};

export type InvitationStatusPluginProps = {
  status?: InvitationStatus;
  statusDate?: Date;
  statusRole?: UserRole;
  clientStatus?: InvitationClientStatus;
  clientStatusDate?: DateLike;
  workerStatus?: InvitationWorkerStatus;
  workerStatusDate?: DateLike;
  statusHistory?: InvitationStatusHistoryItem[];
};
