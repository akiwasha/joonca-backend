import {
  Reminder,
  type Application,
  type Customer,
  type Enrollment,
  type Invoice,
  type Mission,
  type OrderForm,
  type Organization,
  type Populated,
  type Timesheet,
  type User,
  type Worker
} from '@joonca/typings';
import assert from 'assert';
import FormData from 'form-data';
import {JOONCA_STORAGE_ENDPOINT /*, JOONCA_API_ENDPOINT */} from 'src/config/env';
import {URLSearchParams} from 'url';
import client from './client';
import {UpdateQuery} from 'mongodb';
import {WriteableUpdateQuery} from '@mongozest/core';

// import log from 'src/utils/logger';

type UnknownObject = Record<string, unknown>;
type UnknownBody = UnknownObject;
type QueryParams = UnknownObject;
const isString = (maybeString: unknown): maybeString is string => typeof maybeString === 'string';
const parseQueryParams = (queryParams: QueryParams): URLSearchParams =>
  new URLSearchParams(
    Object.keys(queryParams).map<[string, string]>((key) => {
      const value = queryParams[key];
      return [key, isString(value) ? value : JSON.stringify(value)];
    })
  );

type MissionInput = UnknownObject;
type ApplicationInput = UnknownObject;
type EnrollmentInput = UnknownObject;
type InvoiceInput = UnknownObject;
type WorkerInput = UnknownObject;
type OrderFormInput = UnknownObject;
type TimesheetInput = UnknownObject;

export const fetchMissions = async (queryParams: QueryParams = {}): Promise<Mission[]> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Mission[]>('missions', {searchParams});
  return body;
};

export const getMission = async (sid: string, queryParams: QueryParams = {}): Promise<Mission> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Mission>(`missions/${sid}`, {searchParams});
  return body;
};

export const createMission = async (mission: MissionInput): Promise<UnknownBody> => {
  assert(mission);
  const {body} = await client.post<UnknownBody>('missions', {json: mission});
  return body;
};

export const updateMission = async (
  sid: string,
  mission: UpdateQuery<Mission> | WriteableUpdateQuery<Mission>
): Promise<Mission> => {
  assert(sid && mission);
  const {body} = await client.patch<Mission>(`missions/${sid}`, {json: mission});
  return body;
};

export const fetchPastMissions = async ({
  filter,
  ...otherQueryParams
}: {filter?: UnknownObject} & QueryParams = {}): Promise<Mission[]> => {
  const currentDate = new Date().toISOString();
  return await fetchMissions({
    ...otherQueryParams,
    filter: {...(filter || {}), startsAt: {$lt: currentDate}}
    // population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });
};

export const terminateMission = async (sid: string): Promise<UnknownBody> => {
  assert(sid);
  const {body} = await client.post<UnknownBody>(`missions/${sid}/terminate`, {json: {}});
  return body;
};

export const sanitizeMission = async (sid: string): Promise<UnknownBody> => {
  assert(sid);
  const {body} = await client.post<UnknownBody>(`missions/${sid}/sanitize`, {json: {}});
  return body;
};

export const fetchApplications = async (queryParams: QueryParams = {}): Promise<Populated<Application>[]> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Populated<Application>[]>('applications', {searchParams});
  return body;
};
export const fetchEnrollments = async (queryParams: QueryParams = {}): Promise<Enrollment[]> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Enrollment[]>('enrollments', {searchParams});
  return body;
};

export const getEnrollment = async (sid: string, queryParams: QueryParams = {}): Promise<Populated<Enrollment>> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Populated<Enrollment>>(`enrollments/${sid}`, {searchParams});
  return body;
};

export const createEnrollment = async (enrollment: EnrollmentInput): Promise<UnknownBody> => {
  const {body} = await client.post<UnknownBody>('enrollments', {json: enrollment});
  return body;
};

export const updateEnrollment = async (sid: string, enrollment: Partial<Enrollment>): Promise<UnknownBody> => {
  assert(sid);
  const {body} = await client.patch<UnknownBody>(`enrollments/${sid}`, {json: enrollment});
  return body;
};

export const createApplication = async (application: ApplicationInput): Promise<UnknownBody> => {
  const {body} = await client.post<UnknownBody>('applications', {json: application});
  return body;
};

export const terminateApplication = async (sid: string): Promise<UnknownBody> => {
  assert(sid);
  const {body} = await client.post<UnknownBody>(`applications/${sid}/terminate`, {json: {}});
  return body;
};

export const revertApplication = async (sid: string): Promise<UnknownBody> => {
  assert(sid);
  const {body} = await client.post<UnknownBody>(`applications/${sid}/revert`, {json: {}});
  return body;
};

export const updateApplication = async (sid: string, application: Partial<Application>): Promise<UnknownBody> => {
  assert(sid);
  const {body} = await client.patch<UnknownBody>(`applications/${sid}`, {json: application});
  return body;
};

export const getWorker = async (sid: string, queryParams: QueryParams = {}): Promise<Worker> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Worker>(`workers/${sid}`, {searchParams});
  return body;
};

export const updateWorker = async (sid: string, worker: WorkerInput): Promise<UnknownBody> => {
  assert(sid && worker);
  const {body} = await client.patch<UnknownBody>(`workers/${sid}`, {json: worker});
  return body;
};

export const getTimesheet = async (sid: string, queryParams: QueryParams = {}): Promise<Populated<Timesheet>> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Populated<Timesheet>>(`timesheets/${sid}`, {searchParams});
  return body;
};

export const createTimesheet = async (timesheet: TimesheetInput): Promise<UnknownBody> => {
  assert(timesheet);
  const {body} = await client.post<UnknownBody>('timesheets', {json: timesheet});
  return body;
};

export const getCustomer = async (id: string, queryParams: QueryParams = {}): Promise<Populated<Customer>> => {
  assert(id);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Populated<Customer>>(`customers/${id}`, {searchParams});
  return body;
};

export const createInvoice = async (invoice: InvoiceInput): Promise<UnknownBody> => {
  assert(invoice);
  const {body} = await client.post<UnknownBody>('invoices', {json: invoice});
  return body;
};

export const fetchInvoices = async (queryParams: QueryParams = {}): Promise<Invoice[]> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Invoice[]>('invoices', {searchParams});
  return body;
};

export const getInvoice = async (sid: string, queryParams: QueryParams = {}): Promise<Populated<Invoice>> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Populated<Invoice>>(`invoices/${sid}`, {searchParams});
  return body;
};

export const updateInvoice = async (sid: string, invoice: InvoiceInput): Promise<UnknownBody> => {
  assert(sid && invoice);
  const {body} = await client.patch<UnknownBody>(`invoices/${sid}`, {json: invoice});
  return body;
};

export const uploadInvoice = async (
  buffer: Buffer,
  filename: string,
  queryParams: QueryParams = {}
): Promise<UnknownBody> => {
  assert(buffer);
  const searchParams = parseQueryParams(queryParams);
  const formData = new FormData();
  formData.append('file', buffer, {contentType: 'application/pdf', filename});
  const {body} = await client.post<UnknownBody>(`files/upload`, {
    prefixUrl: JOONCA_STORAGE_ENDPOINT,
    searchParams,
    body: formData
  });
  return body;
};
export const createOrderForm = async (orderForm: OrderFormInput): Promise<UnknownBody> => {
  assert(orderForm);
  const {body} = await client.post<UnknownBody>('orderForms', {json: orderForm});
  return body;
};

export const fetchOrderForms = async (queryParams: QueryParams = {}): Promise<OrderForm[]> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<OrderForm[]>('orderForms', {searchParams});
  return body;
};

export const getOrderForm = async (sid: string, queryParams: QueryParams = {}): Promise<Populated<OrderForm>> => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Populated<OrderForm>>(`orderForms/${sid}`, {searchParams});
  return body;
};

export const updateOrderForm = async (sid: string, orderForm: OrderFormInput): Promise<UnknownBody> => {
  assert(sid && orderForm);
  const {body} = await client.patch<UnknownBody>(`orderForms/${sid}`, {json: orderForm});
  return body;
};

export const uploadOrderForm = async (
  buffer: Buffer,
  filename: string,
  queryParams: QueryParams = {}
): Promise<UnknownBody> => {
  assert(buffer);
  const searchParams = parseQueryParams(queryParams);
  const formData = new FormData();
  formData.append('file', buffer, {contentType: 'application/pdf', filename});
  const {body} = await client.post<UnknownBody>(`files/upload`, {
    prefixUrl: JOONCA_STORAGE_ENDPOINT,
    searchParams,
    body: formData
  });
  return body;
};

export const fetchOrganizations = async (queryParams: QueryParams = {}): Promise<Organization[]> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Organization[]>('organizations', {searchParams});
  return body;
};

export const getMonMartinOrg = async () => {
  const organizations = await fetchOrganizations({filter: {name: 'monMartin'}});
  if (!organizations) {
    throw new Error('monMartin organization was not found in the database!');
  }
  return organizations[0];
};

export const fetchUsers = async (queryParams: QueryParams = {}): Promise<User[]> => {
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<User[]>('users', {searchParams});
  return body;
};

export const fetchMonMartinFavouredWorkers = async (): Promise<Worker[]> => {
  const monMartinOrg = await getMonMartinOrg();
  const queryParams = {filter: {whitelistedOrganizations: {$in: [monMartinOrg._id]}}};
  const searchParams = parseQueryParams(queryParams);
  const {body} = await client.get<Worker[]>('workers', {searchParams});
  return body;
};

export const fetchUnconfirmedApplications = async (): Promise<Application[]> => {
  const queryParams = {
    filter: {workerStatus: 'applying', clientStatus: 'scheduled', isClosed: false},
    population: {mission: 1}
  };
  const searchParams = parseQueryParams(queryParams);

  const {body} = await client.get<Application[]>('applications', {searchParams});
  return body;
};

export const fetchUnconfirmedApplicationsToRemind = async (): Promise<Application[]> => {
  const unconfirmedApplications = await fetchUnconfirmedApplications();

  // Filter out unconfirmed applications linked to past missions
  const validApplications = unconfirmedApplications.filter(
    (app) => app._id && new Date((app.mission as Mission).startsAt) > new Date()
  );

  const queryParams = {
    filter: {
      type: 'confirmApplication',
      application: {$in: validApplications.map(({_id}) => _id)}
    },
    sort: {lastSentAt: 1}
  };
  const searchParams = parseQueryParams(queryParams);
  const {body: reminders} = await client.get<Reminder[]>('reminders', {
    searchParams
  });

  // Filter out applications that have already been reminded twice
  const filteredApplications = validApplications.filter((app) => {
    const reminder = reminders.find((rem) => rem.application && rem.application.toString() === app._id!.toString());
    return !reminder || reminder.sentCount < 2;
  });

  return filteredApplications;
};

export const fetchReminders = async (queryParams: QueryParams = {}): Promise<Reminder[]> => {
  const searchParams = parseQueryParams(queryParams);

  const {body} = await client.get<Reminder[]>('reminders', {searchParams});
  return body;
};

export const createReminder = async (reminder: UnknownObject): Promise<UnknownBody> => {
  assert(reminder);
  const {body} = await client.post<UnknownBody>('reminders', {json: reminder});
  return body;
};

export const updateReminder = async (sid: string, reminder: UnknownObject): Promise<UnknownBody> => {
  assert(sid && reminder);
  const {body} = await client.patch<UnknownBody>(`reminders/${sid}`, {json: reminder});
  return body;
};
