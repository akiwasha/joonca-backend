import {EducationLevel, ExperienceLevel, LanguageLevels, Organization, Place, Position} from 'src/app';
import type {DateLike, Document, ForeignRef} from 'src/utils';

export type MissionSalaryType = 'hourly' | 'daily' | 'monthly';

export type MissionDateSlot = {
  startDate: DateLike;
  endDate: DateLike;
  startTime: DateLike;
  endTime: DateLike;
  weekDays: Array<number>;
  ofVariableDuration: boolean;
  estimatedDriftHours?: number;
};

export type Mission = Document & {
  basicActivities?: string[];
  basicSkills?: string[];
  dateSlots: MissionDateSlot[];
  dayCount: number;
  educationLevel: EducationLevel;
  endsAt: Date;
  enrollmentDeadline: Date;
  enrollmentDeadlineHours: number;
  estimatedDriftHours: number;
  experienceLevel: ExperienceLevel;
  headCount: number;
  hourCount: number;
  internalDetails?: string;
  internalReference?: string;
  internalTitle?: string;
  isClosed: boolean;
  languageLevels: LanguageLevels;
  meetingTimeMinutes: number;
  ofMultipleDates: boolean;
  ofVariableDuration: boolean;
  organization: ForeignRef<Organization>;
  place: Place;
  placeDetails?: string;
  placePrivacy: 'public' | 'private';
  placePublicName: string;
  position: ForeignRef<Position>;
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
  startsAt: Date;
  statusDate: Date;
  supportEmail?: string;
  supportPhoneNumber?: string;
};
