import {Expense} from '../ExpenseReport';

export type ExpenseItemPluginProps = Pick<
  Expense,
  'totalAmount' | 'taxPercent' | 'taxAmount' | 'totalAmountIncludingTaxes'
>;
