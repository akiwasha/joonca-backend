import type {Enrollment, Mission, Organization, Position, User, Worker} from 'src/app';
import type {Document, ForeignRef} from 'src/utils';

// export interface ApplicationSchema extends ApplicationSchemaStatusProps, CreatedByPluginProps {

export type Application = Document & {
  enrollment?: ForeignRef<Enrollment>;
  mission: ForeignRef<Mission>;
  organization: ForeignRef<Organization>;
  position: ForeignRef<Position>;
  user: ForeignRef<User>;
  worker: ForeignRef<Worker>;

  isArchivedByWorker: boolean;
  isArchivedByClient: boolean;
  provider: 'joonca' | 'ivalis';
  providerId: string;
};
