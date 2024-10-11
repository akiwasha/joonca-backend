export type CreationProcessResult = {
  createdMissionsCount: number;
  createdApplicationsCount: number;
  createdEnrollmentsCount: number;
  createdOrderFormsCount: number;
  createdTimesheetsCount: number;
  createdInvoicesCount: number;
};

export type UpdateProcessResult = {
  updatedMissionsCount: number;
  updatedApplicationsCount: number;
  updatedEnrollmentsCount: number;
  updatedOrderFormsCount: number;
  updatedTimesheetsCount: number;
  updatedInvoicesCount: number;
};

export type ProcessResult = CreationProcessResult & UpdateProcessResult;
