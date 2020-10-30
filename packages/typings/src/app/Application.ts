import type {Enrollment, Mission, Organization, Position, User, Worker} from './';
import type {Document, ForeignRef} from '../utils';
import type {ApplicationStatusPluginProps} from './plugins';

export type Application = Document &
  ApplicationStatusPluginProps & {
    enrollment?: ForeignRef<Enrollment>;
    mission: ForeignRef<Mission>;
    organization: ForeignRef<Organization>;
    position: ForeignRef<Position>;
    user: ForeignRef<User>;
    worker: ForeignRef<Worker>;

    isArchivedByWorker?: boolean;
    isArchivedByClient?: boolean;
    provider?: 'joonca' | 'ivalis';
    providerId?: string;
  };
