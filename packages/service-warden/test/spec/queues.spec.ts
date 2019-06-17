import Queue from 'bull';
import {testQueueJob} from '../utils';
// import {__overrideMockedApplication} from 'src/api/joonca';

jest.mock('src/api/joonca');
jest.mock('src/api/sirene');

// Bypass global mock
const {default: queue} = jest.requireActual('./../../src/queues/warden');

beforeAll(() => Promise.all([queue.clean(0)]));
afterAll(() => Promise.all([queue.close()]));

afterEach(() => Promise.all([queue.empty()]));

describe('wardenQueue', () => {
  it('should export functions', async () => {
    expect(typeof queue).toEqual('object');
    expect(queue instanceof Queue).toBeTruthy();
  });
  it('should handle a "guardMissionDeadlines" job', async () => {
    const data = await testQueueJob(queue, 'guardMissionDeadlines', {});
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "checkWorkerLegalEntity" job', async () => {
    const data = await testQueueJob(queue, 'checkWorkerLegalEntity', {workerSid: 'foobar'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it('should handle a "createInvoiceFromTimesheet" job', async () => {
    const data = await testQueueJob(queue, 'createInvoiceFromTimesheet', {timesheetSid: 'foobar'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
  it.only('should handle a "generateInvoicePdf" job', async () => {
    const data = await testQueueJob(queue, 'generateInvoicePdf', {invoiceSid: 'foobar'});
    expect(Object.keys(data)).toMatchSnapshot();
  });
});
