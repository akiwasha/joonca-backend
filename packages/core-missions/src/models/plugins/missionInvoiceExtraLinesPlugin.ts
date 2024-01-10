import {InvoiceExtraLine, Mission} from '@joonca/typings';
import {Model, log} from '@mongozest/core';
import {calculateInvoiceExtraLine} from 'src/utils/mission';

export const missionInvoiceExtraLinesPlugin = (model: Model<Mission>): void => {
  model.pre('insert', async (_operation, document) => {
    if (document && document.invoiceExtraLines) {
      const {invoiceExtraLines: baseInvoiceExtraLines} = document;
      const invoiceExtraLines: InvoiceExtraLine[] = baseInvoiceExtraLines.map(calculateInvoiceExtraLine);
      document.invoiceExtraLines = invoiceExtraLines;
    }
  });

  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set) {
      const {invoiceExtraLines: baseInvoiceExtraLines, ...otherProps} = update.$set;
      if (baseInvoiceExtraLines) {
        const invoiceExtraLines: InvoiceExtraLine[] = baseInvoiceExtraLines.map(calculateInvoiceExtraLine);
        update.$set = {...otherProps, invoiceExtraLines};
      }
    }
  });
};
