import {Expense, Mission} from '@joonca/typings';
import {Model} from '@mongozest/core';
import {calculateExpense} from 'src/utils/mission';

export const missionInvoiceExtraLinesPlugin = (model: Model<Mission>): void => {
  model.pre('insert', async (_operation, document) => {
    if (document && document.invoiceExtraLines) {
      const {invoiceExtraLines: baseInvoiceExtraLines} = document;
      const invoiceExtraLines: Expense[] = baseInvoiceExtraLines.map(calculateExpense);
      document.invoiceExtraLines = invoiceExtraLines;
    }
  });

  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set) {
      const {invoiceExtraLines: baseInvoiceExtraLines, ...otherProps} = update.$set;
      if (baseInvoiceExtraLines) {
        const invoiceExtraLines: Expense[] = baseInvoiceExtraLines.map(calculateExpense);
        update.$set = {...otherProps, invoiceExtraLines};
      }
    }
  });
};
