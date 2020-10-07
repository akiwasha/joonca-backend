import type {Application, Mission, Organization, Position, Timesheet, User, Worker} from 'src/app';
import type {Document, ForeignRef} from 'src/utils';
import type {EnrollmentStatusPluginProps} from './plugins';

export type EnrollmentBlame = 'wasLateCancelled' | 'wasLateAborted';

export type Enrollment = Document &
  EnrollmentStatusPluginProps & {
    application: ForeignRef<Application>;
    mission: ForeignRef<Mission>;
    position: ForeignRef<Position>;
    organization: ForeignRef<Organization>;
    worker: ForeignRef<Worker>;
    user: ForeignRef<User>;
    timesheet?: ForeignRef<Timesheet>;

    badgeNumber?: string;
    blames?: EnrollmentBlame[];
    isArchivedByClient?: boolean;
    isArchivedByWorker?: boolean;
    privateComment?: string;
    provider?: 'joonca' | 'ivalis';
    providerId?: string;
    wasBlacklisted?: boolean;
    wasFullfilled?: boolean;
  };
