export type MissionDatesPluginProps = {
  hourCount: number;
  dayCount: number;
  startsAt: Date;
  endsAt: Date;
  hasMultipleDates: boolean;
  hasFlexibleHours: boolean;
  ofVariableDuration: boolean;
  estimatedFlexibleHoursCount: number;
  estimatedDriftHours: number;
  enrollmentDeadline: Date;
  meetingTime: Date;
  weekDays: number[];
};
