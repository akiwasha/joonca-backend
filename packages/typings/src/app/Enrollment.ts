import type {Application, ExpenseReport, Mission, OrderForm, Organization, Position, Timesheet, User, Worker} from './';
import type {Document, ForeignRef} from '../utils';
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
    orderForm?: ForeignRef<OrderForm>;
    expenseReport?: ForeignRef<ExpenseReport>;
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
