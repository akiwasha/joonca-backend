// import assert from 'assert';
import assert from 'assert';
import FormData from 'form-data';
import client from './client';
import {JOONCA_STORAGE_ENDPOINT, JOONCA_API_ENDPOINT} from 'src/config/env';

const isString = (maybeString: any) => typeof maybeString === 'string';
const parseQueryParams = (queryParams: {[s: string]: any}) =>
  Object.keys(queryParams).map(key => {
    const value = queryParams[key];
    return [key, isString(value) ? value : JSON.stringify(value)];
  });

export const fetchMissions = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = new URLSearchParams(searchParams);
  const {body} = await client.get('/missions', {query, json: true});
  return body;
};
export const fetchPastMissions = async ({filter, ...otherQueryParams}: {[s: string]: any} = {}) => {
  const currentDate = new Date().toISOString();
  return await fetchMissions({
    ...otherQueryParams,
    filter: {...filter, startsAt: {$lt: currentDate}}
    // population: {organization: 1, worker: 1, user: 1, mission: 1, position: 1}
  });
};
export const terminateMission = async (sid: string) => {
  assert(sid);
  const {body} = await client.post(`/missions/${sid}/terminate`, {body: {}, json: true});
  return body;
};

export const fetchApplications = async (queryParams: {[s: string]: any} = {}) => {
  const searchParams = parseQueryParams(queryParams);
  const query = new URLSearchParams(searchParams);
  const {body} = await client.get('/applications', {query, json: true});
  return body;
};
export const terminateApplication = async (sid: string) => {
  assert(sid);
  const {body} = await client.post(`/applications/${sid}/terminate`, {body: {}, json: true});
  return body;
};

export const getWorker = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/workers/${sid}`, {query, json: true});
  return body;
};

export const updateWorker = async (sid: string, worker: WorkerInput) => {
  assert(sid && worker);
  const {body} = await client.patch(`/workers/${sid}`, {body: worker, json: true});
  return body;
};

export const getTimesheet = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/timesheets/${sid}`, {query, json: true});
  return body;
};

export const createInvoice = async (invoice: InvoiceInput) => {
  assert(invoice);
  const {body} = await client.post('/invoices', {body: invoice, json: true});
  return body;
};

export const getInvoice = async (sid: string, queryParams: {[s: string]: any} = {}) => {
  assert(sid);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const {body} = await client.get(`/invoices/${sid}`, {query, json: true});
  return body;
};

export const updateInvoice = async (sid: string, invoice: InvoiceInput) => {
  assert(sid && invoice);
  d({invoice});
  const {body} = await client.patch(`/invoices/${sid}`, {body: invoice, json: true});
  return body;
};

export const uploadInvoice = async (buffer: Buffer, filename: string, queryParams: {[s: string]: any} = {}) => {
  assert(buffer);
  const searchParams = parseQueryParams(queryParams);
  const query = searchParams.length ? new URLSearchParams(searchParams) : '';
  const formData = new FormData();
  formData.append('file', buffer, {contentType: 'application/pdf', filename});
  const {body} = await client.post(`/files/upload`, {
    baseUrl: JOONCA_STORAGE_ENDPOINT,
    query,
    json: false,
    body: formData
  });
  return JSON.parse(body);
};
