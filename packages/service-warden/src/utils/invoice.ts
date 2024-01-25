/**
 * Generate the invoice's number with year's number + invoices number
 * First invoice of the year 2023 would be 2023-00001
 * Whenever the year changes, the invoiceNumber suffix is set back to 1
 **/

import {fetchInvoices} from 'src/api/joonca';
import dayjs from 'dayjs';

export const generateInvoiceNumber = async (workerId: string) => {
  // get previous invoice
  const lastInvoice = await fetchInvoices({filter: {worker: workerId}, sort: {createdAt: -1}, limit: 1});
  //if there are no invoices, if the year changed or if previous invoice number used old api format, start from 1
  let newInvoiceNumberSuffix = 1;
  const currentYear = dayjs().format('YYYY');
  if (lastInvoice.length > 0) {
    const previousInvoiceNumber = lastInvoice[0].number;
    const previousInvoiceYear = previousInvoiceNumber.slice(0, 4);
    const usesNewApi = previousInvoiceNumber.length === 10;
    if (usesNewApi && previousInvoiceYear === currentYear) {
      //increment suffix
      const previousInvoiceNumberSuffix = Number(previousInvoiceNumber.slice(5));
      newInvoiceNumberSuffix = previousInvoiceNumberSuffix + 1;
    }
  }
  const paddedSuffix = newInvoiceNumberSuffix.toString().padStart(5, '0');
  return `${currentYear}-${paddedSuffix}`;
};
