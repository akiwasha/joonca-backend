/**
 * Generate the document's number with year's number + documents number
 * First document of the year 2023 would be 2023-00001
 * Whenever the year changes, the documentNumber suffix is set back to 1
 **/

import {fetchInvoices, fetchOrderForms} from 'src/api/joonca';
import dayjs from 'dayjs';

export const generateDocumentNumber = async (workerId: string, documentType: 'invoice' | 'orderForm') => {
  // get previous document
  const lastDocument =
    documentType === 'invoice'
      ? await fetchInvoices({filter: {worker: workerId}, sort: {createdAt: -1}, limit: 1})
      : await fetchOrderForms({filter: {worker: workerId}, sort: {createdAt: -1}, limit: 1});
  //if there are no documents, if the year changed or if previous invoice number used old api format, start from 1
  let newDocumentNumberSuffix = 1;
  const currentYear = dayjs().format('YYYY');
  if (lastDocument.length > 0) {
    const previousDocumentNumber = lastDocument[0].number;
    const previousDocumentYear = previousDocumentNumber.slice(0, 4);
    const usesNewApi = previousDocumentNumber.length === 10;
    if (usesNewApi && previousDocumentYear === currentYear) {
      //increment suffix
      const previousDocumentNumberSuffix = Number(previousDocumentNumber.slice(5));
      newDocumentNumberSuffix = previousDocumentNumberSuffix + 1;
    }
  }
  const paddedSuffix = newDocumentNumberSuffix.toString().padStart(5, '0');
  return `${currentYear}-${paddedSuffix}`;
};
