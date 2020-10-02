import {Organization} from 'src/app';
import type {Application, Mission, Position, Timesheet} from 'src/app';
import type {EnrollmentStatusPluginProps} from 'src/models/plugins';
import type {Document, ForeignRef} from 'src/utils';
import type {Worker, User} from 'src/app';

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

    blames: EnrollmentBlame[];
    wasBlacklisted?: boolean;
    wasFullfilled?: boolean;
    privateComment?: string;

    badgeNumber: string;
    isArchivedByWorker?: boolean;
    isArchivedByClient?: boolean;

    provider: 'joonca' | 'ivalis';
    providerId: string;
    // providerBadgeNumber: string; // @deprecated
  };
