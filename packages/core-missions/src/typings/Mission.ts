import type {ObjectId} from 'mongodb';
// import type {TimesheetHoursPluginProps, TimesheetStatusPluginProps} from 'src/models/plugins';
import type {DateLike, Document, ISODate} from './';
import {LanguageLevels, ExperienceLevel, EducationLevel, Place} from '@joonca/core-users/src/models/schemas';

// extends MissionSchemaDatesProps, MissionSchemaStatusProps, CreatedByPluginProps

export type Mission = Document & {
  // Position
  headCount: number;
  position: ObjectId;
  positionDetails?: string;
  // - Experience
  experienceLevel: ExperienceLevel;
  educationLevel: EducationLevel;
  languageLevels: LanguageLevels;
  // - Salary
  salary: number;
  salaryType: 'hourly' | 'monthly' | 'yearly';

  // Dates
  dateSlots: Array<DateSlot>;
  scheduleDetails?: string;
  enrollmentDeadlineHours: number;
  meetingTimeMinutes: number;

  // Place
  place: Place;
  placeDetails?: string;
  placePublicName: string;
  placePrivacy: 'public' | 'private';

  // Infos
  organization: ObjectId;
  internalTitle?: string;
  internalReference?: string;
  internalDetails?: string;
  privateDetails?: string;
  publicDetails?: string;
  // Contact
  supportEmail?: string;
  supportPhoneNumber?: string;
  // Providers
  provider: 'joonca' | 'ivalis';
  providerId: string;

  // Skills
  basicActivities?: string[];
  specificActivities?: string[];
  basicSkills?: string[];
  specificSkills?: string[];
};
