import type {ObjectId} from 'mongodb';
import type {EnrollmentStatusPluginProps} from 'src/models/plugins';
import type {Document} from './';

export type EnrollmentBlame = 'wasLateCancelled' | 'wasLateAborted';

export type Enrollment = Document &
  EnrollmentStatusPluginProps & {
    application: ObjectId;
    mission: ObjectId;
    position: ObjectId;
    organization: ObjectId;
    worker: ObjectId;
    user: ObjectId;
    timesheet?: ObjectId;

    blames: EnrollmentBlame[];
    wasBlacklisted?: boolean;
    wasFullfilled?: boolean;
    privateComment?: string;

    badgeNumber: string;
    isArchivedByWorker?: boolean;
    isArchivedByClient?: boolean;

    provider: 'joonca' | 'ivalis';
    providerId: string;
    // providerBadgeNumber: string;
  };

/*

export interface EnrollmentSchema extends EnrollmentSchemaStatusProps, CreatedByPluginProps {
  _id?: ObjectId;
  application: ObjectId;
  mission: ObjectId;
  position: ObjectId;
  organization: ObjectId;
  worker: ObjectId;
  user: ObjectId;
  timesheet: ObjectId;
  blames: {
    wasLateCancelled: boolean;
    wasLateAborted: boolean;
  };
  badgeNumber: string;
  isArchivedByWorker: boolean;
  isArchivedByClient: boolean;
  provider: 'joonca' | 'ivalis';
  providerId: string;
  providerBadgeNumber: string;
}
*/
