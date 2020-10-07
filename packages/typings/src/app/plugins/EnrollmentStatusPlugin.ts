import type {User, UserRole} from 'src/app';
import type {ForeignRef} from 'src/utils';

export type EnrollmentOpenedStatus = 'confirmed' | 'performed';
export type EnrollmentClosedStatus = 'cancelled' | 'aborted' | 'deserted' | 'terminated' | 'completed';
export type EnrollmentStatus = EnrollmentOpenedStatus | EnrollmentClosedStatus;

export type EnrollmentStatusHistoryItem = {
  status: EnrollmentStatus;
  date: Date;
  role: UserRole;
  user: ForeignRef<User>;
};

export interface EnrollmentStatusPluginProps {
  status?: EnrollmentStatus;
  statusDate?: Date;
  statusHistory?: EnrollmentStatusHistoryItem[];
  isClosed?: boolean;
}
