import {DateLike} from '@joonca/typings';

export type ExcelMission = {
  VersionDate: DateLike;
  Session: string;
  'Etat Session': 'Annulée' | 'Clôturée' | 'Confirmée' | 'Convoquée' | 'Facturée' | 'Prescripteur validé';
  Libellé: string;
  Debut: Date;
  Fin: Date;
  'Heure debut': string; //'8:30'
  Lieu: string;
  Animateur: string;
};

export type ValidCarrefourMissionStatus = 'published' | 'scheduled' | 'cancelled' | 'ended' | 'draft';

export type CreationProcessResult = {
  createdMissionsCount: number;
  createdApplicationsCount: number;
  createdEnrollmentsCount: number;
  createdOrderFormsCount: number;
  createdTimesheetsCount: number;
  createdInvoicesCount: number;
};

export type UpdateProcessResult = {
  updatedMissionsCount: number;
  updatedApplicationsCount: number;
  updatedEnrollmentsCount: number;
  updatedOrderFormsCount: number;
  updatedTimesheetsCount: number;
  updatedInvoicesCount: number;
};

export type ProcessResult = CreationProcessResult & UpdateProcessResult & {replacedWorkersCount: number};
