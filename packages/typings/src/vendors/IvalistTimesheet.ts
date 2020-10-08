import {SalesforceId, IvalisDate} from './IvalisGenerics';

export type IvalisTimesheetCorrection = {
  id: SalesforceId;
  idExternal: string;
  hrProviderComment: string;
  initiatedByIvalis: boolean;
  ivalisComment: string;
  pending: false;
  timestamp: IvalisDate;
};
export type IvalisTimesheetWorkPeriod = {
  start: IvalisDate;
  end: IvalisDate;
};
export type IvalisTimesheetWorkHours = {
  total: number;
  day: number;
  night: number;
};

export type IvalisTimesheet = {
  id: SalesforceId;
  idExternal: string;
  acronym: string;
  blacklisted: boolean;
  corrections?: IvalisTimesheetCorrection[];
  earlyDeparture: boolean;
  enrollmentId: SalesforceId;
  level: number;
  orderId: SalesforceId;
  personId: SalesforceId;
  role: 'CT';
  subsidiary: 'FRANCE';
  timestamp: IvalisDate;
  validated: boolean;
  validationComment?: string;
  workHours: IvalisTimesheetWorkHours;
  workPeriods: IvalisTimesheetWorkPeriod[];
};
