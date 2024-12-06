import {Application, Document, ForeignRef} from '..';

export type Reminder = Document & {
  application?: ForeignRef<Application>;
  type: 'confirmApplication'; //may be extended in the future (e.g. 'sendTimesheet', 'validateTimesheet')
  sentCount: number;
  lastSentAt: Date;
};
