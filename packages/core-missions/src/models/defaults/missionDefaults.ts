import type {Mission} from '@joonca/typings';

export const MISSION_DEFAULTS: Required<Pick<
  Mission,
  'experienceLevel' | 'educationLevel' | 'enrollmentDeadlineHours' | 'meetingTimeMinutes'
>> = {
  experienceLevel: 'A1',
  educationLevel: 'L6',
  enrollmentDeadlineHours: 2,
  meetingTimeMinutes: 15
};
