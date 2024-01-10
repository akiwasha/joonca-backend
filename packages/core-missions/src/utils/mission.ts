import {InvoiceExtraLine, Mission} from '@joonca/typings';

export const calculateInvoiceExtraLine = (invoiceExtraLine: InvoiceExtraLine) => {
  const taxPercent = invoiceExtraLine.vatApplicable ? 0.2 : 0;
  const totalAmount = invoiceExtraLine.quantity * invoiceExtraLine.price;
  const taxAmount = totalAmount * taxPercent;
  const totalAmountIncludingTaxes = totalAmount + taxAmount;

  return {
    label: invoiceExtraLine.label,
    quantity: invoiceExtraLine.quantity,
    price: invoiceExtraLine.price,
    vatApplicable: invoiceExtraLine.vatApplicable,
    totalAmount,
    taxPercent,
    taxAmount,
    totalAmountIncludingTaxes
  };
};

export const calculateInvoiceExtraLineTotals = (
  invoiceExtraLines: InvoiceExtraLine[] | undefined,
  property: keyof InvoiceExtraLine
) => invoiceExtraLines?.reduce((acc, curr) => acc + Number(curr[property] || 0), 0) ?? 0;
