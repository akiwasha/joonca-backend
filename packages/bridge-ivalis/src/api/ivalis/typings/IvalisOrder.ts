import {SalesforceId, IvalisDate, IvalisId, IvalisDateTime, IvalisTimestamp} from './IvalisGenerics';

export type IvalisOrder = {
  hrProviderId: SalesforceId;
  id: SalesforceId;
  idExternal: string;
  idValis: IvalisId;
  mission: {
    description: string;
    id: SalesforceId;
    idValis: IvalisId;
    location: {
      address: {
        city: string;
        country: string;
        postalCode: number;
        state: string;
        street: string;
      };
      comment: string;
    };
    schedule: {
      estimatedDuration: number;
      meetingTime: IvalisDateTime;
      startTime: IvalisDateTime;
    };
    subProject: {
      date: IvalisDate;
      id: SalesforceId;
      idValis: IvalisId;
      project: {
        id: SalesforceId;
        idValis: IvalisId;
        store: {
          brand: string;
          name: string;
          reference: number;
        };
      };
    };
  };
  reply: {
    comment: string;
  };
  request: {
    additionalPersonsMandatory: boolean;
    enrollmentDeadline: IvalisDateTime;
    maxHourlyRateCurrency: 'EUR';
    numberAdditionalPersons: number;
    numberPersons: number;
  };
  description?: {};
  status: 'accepted';
  subsidiary: 'FRANCE';
  timestamp: IvalisTimestamp;
};
