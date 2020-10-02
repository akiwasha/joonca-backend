import type {Document, DateLike} from 'src/utils';
import type {Place} from 'src/app';

export type LanguageLevel = 'A1' | 'A2' | 'B1' | 'C1' | 'C2';
export type LanguageLevels = Record<string, LanguageLevel>;
export type ExperienceLevel = 'A1' | 'A2' | 'B1' | 'B2';
export type EducationLevel = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6';

export type WorkerExperience = {
  organization: string;
  title: string;
  location: string;
  isUnderway: boolean;
  summary: string;
  startDate: DateLike;
  endDate: DateLike;
};
export type WorkerCertificate = {
  organization: string;
  title: string;
  location: string;
  year: number;
  summary: string;
};
export type WorkerLicense = 'auto' | 'moto' | 'truck' | 'bus';

export type Worker = Document & {
  nationality: string;
  gender: 'male' | 'female';
  birthDate?: DateLike;
  homePlace: Place;
  experiences: WorkerExperience[];
  certificates: WorkerCertificate[];
  licenses: {[s in WorkerLicense]?: number};
  languages: LanguageLevels;
  legalEntity: {[s: string]: string};
  legalIdentity: {[s: string]: string};
  bankAccount: {[s: string]: string};
};
