import {Enrollment, Mission, Organization, Position, User, Worker} from 'src/app';
import type {TimesheetHoursPluginProps, TimesheetStatusPluginProps} from 'src/app/plugins';
import type {DateLike, Document, ForeignRef, ISODate} from 'src/utils';

export type TimesheetBlame = 'wasLateArrival' | 'wasEarlyDeparture' | 'wasExcluded';

export type TimesheetWorkPeriod<T extends DateLike = ISODate> = {
  startDate: T;
  endDate: T;
};

export type TimesheetCorrection = {
  workPeriods: TimesheetWorkPeriod[];
  comment?: string;
  status: 'pending' | 'accepted' | 'refused';
  reply?: string;
  date: Date;
};

export type Timesheet = Document &
  TimesheetHoursPluginProps &
  TimesheetStatusPluginProps & {
    enrollment: ForeignRef<Enrollment>;
    mission: ForeignRef<Mission>;
    organization: ForeignRef<Organization>;
    position: ForeignRef<Position>;
    user: ForeignRef<User>;
    worker: ForeignRef<Worker>;

    blames: TimesheetBlame[];
    correctedWorkPeriods?: TimesheetWorkPeriod[];
    correction?: TimesheetCorrection;
    privateComment?: string;
    wasBlacklisted: boolean;
    wasFullfilled: boolean;
    workPeriods: TimesheetWorkPeriod[];

    provider: 'joonca' | 'ivalis';
    providerId?: string;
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
