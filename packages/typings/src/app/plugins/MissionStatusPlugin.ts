import type {User} from '../';
import type {ForeignRef} from '../../utils';

export type MissionOpenStatus = 'incompletedraft' | 'draft' | 'published' | 'scheduled' | 'started' | 'elapsed';
export type MissionClosedStatus = 'cancelled' | 'terminated' | 'aborted' | 'ended';
export type MissionStatus = MissionOpenStatus | MissionClosedStatus;

export type MissionStatusHistoryItem = {
  status: MissionStatus;
  date: Date;
  user: ForeignRef<User>;
};

export type MissionStatusPluginProps = {
  status?: MissionStatus;
  statusDate?: Date;
  statusHistory?: Array<MissionStatusHistoryItem>;
  isIncompleteDraft?: boolean;
  isDraft?: boolean;
  isPublished?: boolean;
  isScheduled?: boolean;
  isClosed?: boolean;
};
