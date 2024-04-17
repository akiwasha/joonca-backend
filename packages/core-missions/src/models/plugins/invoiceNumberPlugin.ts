import {Invoice, Organization} from '@joonca/typings';
import {Model} from '@mongozest/core';
import {generateDocumentNumber} from '@joonca/service-warden/src/utils';

export const invoiceNumberPlugin = (model: Model<Invoice>): void => {
  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set && update.$set.worker) {
      const doc = await model.findOne(_filter, {projection: {isManuallyEdited: 1, isDraft: 1, _sid: 1}});
      if (!doc || update.$set.worker === doc.worker) {
        return;
      }
      const {isManuallyEdited, isDraft} = doc;
      if (!isManuallyEdited || !isDraft) {
        return;
      }
      const workerId = update.$set.worker;
      const invoiceNumber = await generateDocumentNumber(workerId.toString(), 'invoice');
      Object.assign(update.$set, {number: invoiceNumber});
    }
  });
};
