//
// # Public

import {IS_DEV} from 'src/config/env';

// ## Filters
export const PUBLIC_MISSIONS_FILTER = () => ({
  isPublished: true,
  isClosed: false,
  enrollmentDeadline: {$gte: new Date()},
  visibility: 'public'
});

// ## Projections
export const PUBLIC_MISSIONS_PROJECTION = {
  _id: 0,
  _sid: 1,
  dateSlots: 1,
  startsAt: 1,
  endsAt: 1,
  hourCount: 1,
  dayCount: 1,
  salary: 1,
  ofVariableDuration: 1,
  hasFlexibleHours: 1,
  estimatedFlexibleHours: 1,
  estimatedDriftHours: 1,
  enrollmentDeadline: 1,
  experienceLevel: 1,
  educationLevel: 1,
  isRemote: 1,
  languageLevels: 1,
  positionDetails: 1,
  publicDetails: 1,
  'place.locality': 1,
  'place.postalCode': 1,
  'place.location': 1,
  publishedAt: 1,
  scheduledAt: 1,
  createdAt: 1,
  isPerformedForCustomer: 1,
  customer: 1,
  displayCustomer: 1
};
export const PUBLIC_POSITIONS_PROJECTION = {_id: 0, _sid: 1, name: 1, skills: 1, picture: 1};
export const PUBLIC_ORGANIZATIONS_PROJECTION = {_id: 0, _sid: 1, name: 1, picture: 1};
// ## Populations
export const PUBLIC_MISSIONS_POPULATION = {
  position: PUBLIC_POSITIONS_PROJECTION,
  organization: PUBLIC_ORGANIZATIONS_PROJECTION
};

// Throttle
export const PUBLIC_MISSIONS_THROTTLE = 5 * 1e3;
export const PUBLIC_POSITIONS_THROTTLE = 30 * 1e3;

//
// # Worker

// ## Filters
export const WORKER_MISSIONS_FILTER = ({
  blacklistedOrganizations = [],
  whitelistedOrganizations = [],
  ...otherFilters
}) => {
  const deadline = IS_DEV ? new Date('2021-12-01T00:00:00Z') : new Date();
  const defaultFilter = {isPublished: true, enrollmentDeadline: {$gte: deadline}};
  const {position} = otherFilters;
  const filters = [
    {
      isPublished: true,
      enrollmentDeadline: {$gte: deadline},
      organization: {$nin: blacklistedOrganizations},
      ...(position && {position})
    },
    {
      $or: [{visibility: 'public'}, {visibility: 'protected', organization: {$in: whitelistedOrganizations}}]
    }
  ];
  return filters;
};
export const WORKER_TIMESHEETS_FILTER = {status: {$ne: 'draft'}};

// ## Projections
export const WORKER_APPLICATIONS_PROJECTION = {
  _id: 1,
  _sid: 1,
  mission: 1,
  workerStatus: 1,
  workerStatusDate: 1,
  clientStatus: 1,
  clientStatusDate: 1,
  status: 1,
  statusDate: 1,
  isClosed: 1,
  createdAt: 1
};
export const WORKER_CUSTOMERS_PROJECTION = {
  _id: 1,
  _sid: 1,
  name: 1
};
export const WORKER_ENROLLMENTS_PROJECTION = {
  _id: 1,
  _sid: 1,
  badgeNumber: 1,
  createdAt: 1,
  isClosed: 1,
  mission: 1,
  organization: 1,
  position: 1,
  status: 1,
  statusDate: 1,
  timesheet: 1,
  expenseReport: 1
};

export const WORKER_MISSIONS_PROJECTION = {
  _id: 1,
  _sid: 1,
  dateSlots: 1,
  dayCount: 1,
  educationLevel: 1,
  endsAt: 1,
  enrollmentDeadlineHours: 1,
  hasFlexibleHours: 1,
  estimatedFlexibleHours: 1,
  estimatedDriftHours: 1,
  experienceLevel: 1,
  hourCount: 1,
  channel: 1,
  meetingUrl: 1,
  isCarrefourMission: 1,
  isPerformedForCustomer: 1,
  isRemote: 1,
  languageLevels: 1,
  meetingTimeMinutes: 1,
  minuteCount: 1,
  ofVariableDuration: 1,
  organization: 1,
  isLocationApproximate: 1,
  locationApproximateDetails: 1,
  place: 1,
  placeDetails: 1,
  placePrivacy: 1,
  placePublicName: 1,
  position: 1,
  positionDetails: 1,
  privateDetails: 1,
  publicDetails: 1,
  salary: 1,
  salaryType: 1,
  scheduleDetails: 1,
  startsAt: 1,
  supportEmail: 1,
  visibility: 1,
  customer: 1,
  displayCustomer: 1,
  weekDays: 1
};

export const WORKER_ORGANIZATIONS_PROJECTION = {_sid: 1, avatar: 1, name: 1, supportEmail: 1, supportPhoneNumber: 1};
export const WORKER_POSITIONS_PROJECTION = {_sid: 1, name: 1, picture: 1};
export const WORKER_TIMESHEETS_PROJECTION = {
  _id: 1,
  _sid: 1,
  mission: 1,
  position: 1,
  organization: 1,
  enrollment: 1,
  // workHours: 1,
  hourCount: 1,
  minuteCount: 1,
  isValidated: 1,
  validatedAt: 1,
  workPeriods: 1,
  blames: 1,
  createdAt: 1,
  updatedAt: 1,
  status: 1,
  statusDate: 1
};

// ## Populations
export const WORKER_MISSIONS_POPULATION = {
  position: WORKER_POSITIONS_PROJECTION,
  organization: WORKER_ORGANIZATIONS_PROJECTION,
  customer: WORKER_CUSTOMERS_PROJECTION
};

export const WORKER_APPLICATIONS_POPULATION = {
  mission: WORKER_MISSIONS_PROJECTION,
  position: WORKER_POSITIONS_PROJECTION,
  organization: WORKER_ORGANIZATIONS_PROJECTION
};

export const WORKER_INVOICE_PROJECTION = {
  _sid: 1,
  position: 1,
  organization: 1,
  number: 1,
  customNumber: 1,
  amount: 1,
  description: 1,
  periodStartsAt: 1,
  periodEndsAt: 1,
  isPaid: 1,
  file: 1,
  createdAt: 1
};

export const WORKER_INVOICE_POPULATION = {
  position: WORKER_POSITIONS_PROJECTION,
  organization: WORKER_ORGANIZATIONS_PROJECTION
};
export const WORKER_ORDERFORM_PROJECTION = {
  _sid: 1,
  position: 1,
  organization: 1,
  number: 1,
  customNumber: 1,
  amount: 1,
  description: 1,
  periodStartsAt: 1,
  periodEndsAt: 1,
  isPaid: 1,
  file: 1,
  createdAt: 1
};

export const WORKER_ORDERFORM_POPULATION = {
  position: WORKER_POSITIONS_PROJECTION,
  organization: WORKER_ORGANIZATIONS_PROJECTION
};
