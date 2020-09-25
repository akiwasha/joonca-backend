import type {ObjectId} from 'mongodb';
import type {TimesheetHoursPluginProps, TimesheetStatusPluginProps} from 'src/models/plugins';
import type {DateLike, Document, ISODate} from './';

export type TimesheetBlame = 'wasLateArrival' | 'wasEarlyDeparture' | 'wasExcluded';

export type TimesheetWorkPeriod<T extends DateLike = ISODate> = {
  startDate: T;
  endDate: T;
};

export type TimesheetCorrection = {
  workPeriods: TimesheetWorkPeriod[];
  comment: string;
  status: 'pending' | 'accepted' | 'refused';
  reply: string;
  date: Date;
};

export type Timesheet = Document &
  TimesheetHoursPluginProps &
  TimesheetStatusPluginProps & {
    enrollment: ObjectId;
    mission: ObjectId;
    organization: ObjectId;
    position: ObjectId;
    user: ObjectId;
    worker: ObjectId;

    workPeriods: TimesheetWorkPeriod[];
    correctedWorkPeriods: TimesheetWorkPeriod[];
    correction: TimesheetCorrection;

    blames: TimesheetBlame[];
    wasBlacklisted: boolean;
    wasFullfilled: boolean;
    privateComment?: string;
  };

// workBlames: {
//   wasLateArrival: boolean;
//   wasEarlyDeparture: boolean;
//   wasExcluded: boolean;
// };
// workHours: {
//   day: number;
//   night: number;
//   total: number;
// };
