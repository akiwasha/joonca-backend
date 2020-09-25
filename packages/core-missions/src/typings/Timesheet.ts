import type {ObjectId} from 'mongodb';
import type {TimesheetStatusPluginProps} from 'src/models/plugins';
import type {Document, DateLike, ISODate} from './';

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
  TimesheetStatusPluginProps & {
    enrollment: ObjectId;
    mission: ObjectId;
    organization: ObjectId;
    position: ObjectId;
    user: ObjectId;
    worker: ObjectId;

    workPeriods: TimesheetWorkPeriod[];
    wasBlacklisted: boolean;
    wasFullfilled: boolean;
    // workBlames: {
    //   wasLateArrival: boolean;
    //   wasEarlyDeparture: boolean;
    //   wasExcluded: boolean;
    // };
    workBlames: string[];

    workHours: {
      day: number;
      night: number;
      total: number;
    };
    correctedWorkPeriods: TimesheetWorkPeriod[];
    correction: TimesheetCorrection;
  };
