import {Expense, ExpenseStatus, Mission, UserRole} from '@joonca/typings';

export const calculateExpense = (invoiceExtraLine: Expense) => {
  const taxPercent = invoiceExtraLine.vatApplicable ? 20 : 0;
  const totalAmount = invoiceExtraLine.quantity * invoiceExtraLine.price;
  const taxAmount = (totalAmount * taxPercent) / 100;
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

export const calculateExpenseTotals = (invoiceExtraLines: Expense[] | undefined, property: keyof Expense) =>
  invoiceExtraLines?.reduce((acc, curr) => acc + Number(curr[property] || 0), 0) ?? 0;

export const getDefaultReportStatus = (statusRole: UserRole): ExpenseStatus => {
  switch (statusRole) {
    case 'worker':
      return 'approvedByWorker';
    case 'client':
    case 'admin':
      return 'approvedByClient';
    default:
      throw new Error(`Unexpected statusRole=${statusRole}`);
  }
};
