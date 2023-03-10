import {IS_TEST} from '@joonca/utils-maps/src/config/env';
import assert from 'assert';
import {Job} from 'bull';
import 'dayjs/locale/fr';
import puppeteer from 'puppeteer';
import {getInvoice, updateInvoice, uploadInvoice} from 'src/api/joonca';
import {JOONCA_ADMIN_API_KEY, JOONCA_API_ENDPOINT, PUPPETEER_EXECUTABLE_PATH, USER_AGENT} from 'src/config/env';
import {waitFor} from 'src/utils';
import log, {chalkString} from 'src/utils/logger';

export const generateInvoicePdf = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {invoiceSid} = data;
  let value = null;

  assert(invoiceSid, `Missing invoiceSid in job data`);
  const invoice = await getInvoice(invoiceSid, {
    population: {enrollment: 1, mission: 1, organization: 1, position: 1, user: 1, worker: 1}
  });
  assert(invoice, `Invoice with _sid=${invoiceSid} not found`);

  const browser = await puppeteer.launch({
    executablePath: PUPPETEER_EXECUTABLE_PATH,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });
  assert(browser, 'puppeteer.launch() failed silently');

  if (IS_TEST) {
    await browser.close();
    return {ok: 1, value};
  }

  try {
    // First generate pdf via puppeteer
    const page = await browser.newPage();
    const url = `${JOONCA_API_ENDPOINT}/invoices/${invoiceSid}/view`;
    const headers = {
      Authorization: `ApiKey ${JOONCA_ADMIN_API_KEY}`,
      'User-Agent': USER_AGENT
    };
    await page.setExtraHTTPHeaders(headers);
    log.info(`Opening url=${chalkString(url)} to generate pdf`);
    await page.goto(`${JOONCA_API_ENDPOINT}/invoices/${invoiceSid}/view`, {waitUntil: 'networkidle2'});
    await page.waitForSelector('#end');
    await page.emulateMediaType('screen');
    await waitFor(500);
    const buffer = await page.pdf({format: 'a4', printBackground: true});
    // Then upload the pdf file to storage
    const fileName = `invoice_${invoiceSid}`;
    const uploadResult = await uploadInvoice(buffer, fileName, {
      owner: invoice.user._id,
      key: `invoices/${fileName}`
    });
    assert(uploadResult.uri, 'Expected a "uploadResult.uri"');
    // Then update the invoice with the file
    const updateResult = await updateInvoice(invoiceSid, {file: uploadResult.uri, isDraft: false});
    value = {uri: uploadResult.uri};
  } finally {
    await browser.close();
  }
  return {ok: value ? 1 : 0, value};
};
