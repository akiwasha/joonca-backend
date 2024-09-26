import type {Document, DateLike, FileRef, ForeignRef} from '../utils';
import type {Place} from '../utils';
import {Organization} from './Organization';
import {User} from './User';

export type LanguageLevel = 'A1' | 'A2' | 'B1' | 'C1' | 'C2';
export type LanguageLevels = Record<string, LanguageLevel>;
export type ExperienceLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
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
export type WorkerLicenses = {[s in WorkerLicense]?: number};

export type WorkerLegalEntity = {
  form: string;
  formCode: string;
  number: string;
  numberDate: DateLike;
  verificationError: string;
  verificationStatus: 'pending' | 'success' | 'failure';
  isVerified: boolean;
  vatCollector: boolean;
  vatNumber?: number;
  shareCapital?: string;
};

export type WorkerLegalIdentity = {
  document: {recto: FileRef; verso: FileRef; type: 'idCard' | 'passport' | 'residencePermit'};
  documentDate: DateLike;
  verificationError: string;
  verificationStatus: 'pending' | 'success' | 'failure';
  isVerified: boolean;
  verificationDate: DateLike;
};

export type WorkerBankAccount = {
  holder: string;
  iban: string;
  bic: string;
};

export type WorkerDocument = {
  type: 'recommendationLetter' | 'kbis' | 'insuranceCertificate' | 'other';
  name: string;
  path: string;
};

export type WorkplaceRole = {organization: ForeignRef<Organization>; name: string};

export type Worker = Document & {
  user: ForeignRef<User>;
  birthDate?: DateLike;
  nationality: string;
  gender: 'male' | 'female';
  experiences?: WorkerExperience[];
  certificates?: WorkerCertificate[];
  licenses?: WorkerLicenses;
  languages?: LanguageLevels;
  // qualities: Quality[];
  // availableSlots;
  // availableRegions;
  bankAccount?: WorkerBankAccount;
  homePlace?: Place;
  // legalStatus;
  legalEntity?: WorkerLegalEntity;
  legalIdentity?: WorkerLegalIdentity;
  hasAcceptedTerms?: boolean;
  hasAcceptedTermsAt?: DateLike;
  hasAcceptedPrivacy?: boolean;
  hasAcceptedPrivacyAt?: DateLike;
  blacklistedOrganizations?: ForeignRef<Organization>[];
  whitelistedOrganizations?: ForeignRef<Organization>[];
  // providers;
  documents?: WorkerDocument[];
  workplaceRoles?: WorkplaceRole[];
};
