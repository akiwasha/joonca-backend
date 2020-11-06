export type MissionDatesPluginProps = {
  hourCount: number;
  dayCount: number;
  startsAt: Date;
  endsAt: Date;
  hasMultipleDates: boolean;
  hasFlexibleHours: boolean;
  estimatedFlexibleHoursCount: number;
  ofVariableDuration: boolean;
  estimatedDriftHours: number;
  enrollmentDeadline: Date;
  meetingTime: Date;
  weekDays: number[];
};
