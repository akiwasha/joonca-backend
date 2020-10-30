import type {EducationLevel, ExperienceLevel, LanguageLevels, Organization, Position} from 'src/app';
import type {DateLike, Document, Place, ForeignRef} from 'src/utils';
import type {MissionStatusPluginProps} from './plugins';

export type MissionSalaryType = 'hourly' | 'daily' | 'monthly';

export type MissionDateSlot = {
  startDate: DateLike;
  endDate: DateLike;
  startTime: DateLike;
  endTime: DateLike;
  weekDays?: Array<number>;
  ofVariableDuration?: boolean;
  estimatedDriftHours?: number;
};

export type MissionDateSlotsVirtuals = {
  startsAt?: Date;
  endsAt?: Date;
  dayCount?: number;
  hourCount?: number;
};

export type MissionOtherVirtuals = {
  enrollmentDeadline?: Date;
  meetingTime?: Date;
  // ofVariableDuration?: boolean;
  estimatedDriftHours?: number;
};

export type Mission = Document &
  MissionDateSlotsVirtuals &
  MissionOtherVirtuals &
  MissionStatusPluginProps & {
    position: ForeignRef<Position>;
    organization: ForeignRef<Organization>;
    //
    basicActivities?: string[];
    basicSkills?: string[];
    dateSlots: MissionDateSlot[];
    educationLevel: EducationLevel;
    enrollmentDeadlineHours: number;
    estimatedFlexibleHoursCount?: number;
    experienceLevel: ExperienceLevel;
    headCount: number;
    internalDetails?: string;
    internalReference?: string;
    internalTitle?: string;
    isClosed: boolean;
    languageLevels: LanguageLevels;
    meetingTimeMinutes: number;
    hasMultipleDates: boolean;
    hasFlexibleHours: boolean;
    ofVariableDuration: boolean;
    place: Place;
    placeDetails?: string;
    placePrivacy: 'public' | 'private';
    placePublicName: string;
    positionDetails?: string;
    privateDetails?: string;
    provider: 'joonca' | 'ivalis';
    providerId: string;
    publicDetails?: string;
    salary: number;
    salaryType: MissionSalaryType;
    scheduleDetails?: string;
    specificActivities?: string[];
    specificSkills?: string[];
    supportEmail?: string;
    supportPhoneNumber?: string;
  };
