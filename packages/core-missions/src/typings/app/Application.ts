import type {Document, ForeignRef} from 'src/typings/utils';
import type {Mission, Position, Enrollment} from 'src/typings';
import type {Worker, User, Organization} from '@joonca/core-users/src/typings';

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
