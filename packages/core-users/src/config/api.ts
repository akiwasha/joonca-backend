export const WORKER_USER_PROJECTION = {
  _sid: 1,
  avatar: 1,
  firstName: 1,
  lastName: 1,
  email: 1
};

export const WORKER_PROJECTION = {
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
  hasAcceptedPrivacy: 1
};

export const WORKER_POPULATION = {
  user: WORKER_USER_PROJECTION
};
