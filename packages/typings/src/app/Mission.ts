import type {Customer, EducationLevel, ExperienceLevel, LanguageLevels, Organization, Position} from './';
import type {DateLike, Document, Place, ForeignRef} from '../utils';
import type {MissionCustomerDataPluginProps, MissionDatesPluginProps, MissionStatusPluginProps} from './plugins';

export type MissionVisibility = 'public' | 'protected' | 'private';
export type MissionSalaryType = 'flat' | 'hourly' | 'daily' | 'monthly';

export type MissionDateSlot = {
  startDate: DateLike;
  endDate: DateLike;
  startTime: DateLike;
  endTime: DateLike;
  weekDays?: Array<number>;
  hasFlexibleHours?: boolean; // @deprecated
  estimatedDriftHours?: number;
};

export type Mission = Document &
  MissionDatesPluginProps &
  MissionStatusPluginProps &
  MissionCustomerDataPluginProps & {
    position: ForeignRef<Position>;
    organization: ForeignRef<Organization>;
    basicActivities?: string[];
    basicSkills?: string[];
    isPerformedForCustomer?: boolean;
    customer?: ForeignRef<Customer>;
    displayCustomer?: {onMission?: boolean; onInvoice?: boolean};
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
    channel?: 'onSite' | 'hybrid' | 'remote';
    meetingUrl?: string;
    isRemote: boolean;
    isLocationApproximate?: boolean;
    locationApproximateDetails?: string;
    nomenclature?: string;
    place?: Place;
    placeDetails?: string;
    placePrivacy?: 'public' | 'private';
    placePublicName: string;
    planningColor?: string;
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
    visibility: MissionVisibility;
  };
