import {Client, Organization, User, Worker} from '@joonca/typings';

type Projection<T> = {[K in keyof T]?: 0 | 1};

export const WORKER_USER_PROJECTION: Projection<User> = {
  _sid: 1,
  avatar: 1,
  firstName: 1,
  lastName: 1,
  phoneNumber: 1,
  email: 1,
  isEmailVerified: 1
};

export const CLIENT_USER_PROJECTION: Projection<User> = {
  _sid: 1,
  avatar: 1,
  firstName: 1,
  lastName: 1,
  phoneNumber: 1,
  email: 1
};

export const CLIENT_ORGANIZATION_PROJECTION: Projection<Organization> = {
  _sid: 1,
  name: 1,
  description: 1,
  legal: 1,
  address: 1,
  contactEmail: 1,
  invoiceEmail: 1
};

export const WORKER_PROJECTION: Projection<Worker> = {
  _sid: 1,
  availableRegions: 1,
  availableSlots: 1,
  bankAccount: 1,
  birthDate: 1,
  certificates: 1,
  documents: 1,
  experiences: 1,
  gender: 1,
  homePlace: 1,
  languages: 1,
  legalEntity: 1,
  legalIdentity: 1,
  legalStatus: 1,
  licenses: 1,
  nationality: 1,
  user: 1,
  hasAcceptedTerms: 1,
  hasAcceptedTermsAt: 1,
  hasAcceptedPrivacy: 1,
  hasAcceptedPrivacyAt: 1,
  isEmailVerified: 1
};

export const CLIENT_PROJECTION: Projection<Client> = {
  _sid: 1,
  birthDate: 1,
  gender: 1,
  homePlace: 1,
  nationality: 1,
  user: 1,
  organization: 1,
  hasAcceptedTerms: 1,
  hasAcceptedTermsAt: 1,
  hasAcceptedPrivacy: 1,
  hasAcceptedPrivacyAt: 1
};

export const WORKER_POPULATION = {
  user: WORKER_USER_PROJECTION
};

export const CLIENT_POPULATION = {
  user: CLIENT_USER_PROJECTION,
  organization: CLIENT_ORGANIZATION_PROJECTION
};

export const CLIENT_WORKER_PROJECTION: Projection<Worker> = {
  _sid: 1,
  availableRegions: 1,
  availableSlots: 1,
  bankAccount: 1,
  birthDate: 1,
  certificates: 1,
  experiences: 1,
  gender: 1,
  homePlace: 1,
  languages: 1,
  legalEntity: 1,
  legalIdentity: 1,
  legalStatus: 1,
  licenses: 1,
  nationality: 1,
  user: 1,
  hasAcceptedTerms: 1,
  hasAcceptedPrivacy: 1,
  createdAt: 1,
  documents: 1,
  workplaceRoles: 1
};

export const CLIENT_WORKER_USER_PROJECTION: Projection<Worker> = {
  _sid: 1,
  avatar: 1,
  firstName: 1,
  lastName: 1,
  phoneNumber: 1,
  email: 1,
  isBlocked: 1
};
