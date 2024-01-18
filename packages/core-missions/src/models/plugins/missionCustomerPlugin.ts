import {Customer, Mission} from '@joonca/typings';
import {Model} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';

export const missionCustomerPlugin = (model: Model<Mission>): void => {
  const customerModel = model.otherModel<Customer>('Customer');

  model.pre('insert', async (_operation, document) => {
    if (document && document.isPerformedForCustomer && document.customerId) {
      const {customerId} = document;
      const customerData = await customerModel.findBySid(customerId);
      if (!customerData) {
        throw createError(400);
      }
      const customer = {_sid: customerId, name: customerData.name};
      delete document.customerId;

      document.customer = customer;
    }
  });

  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set) {
      const {customerId, customPosition, ...otherProps} = update.$set;
      const previousUnset = update.$unset;
      if (update.$set.isPerformedForCustomer) {
        assert(customerId, 'customerId is required');
        const customerData = await customerModel.findBySid(customerId);
        if (!customerData) {
          throw createError(400);
        }
        const customer = {_sid: customerId, name: customerData.name};
        update.$set = {...otherProps, customer};
      } else {
        delete update.$set.customer;
        delete update.$set.customerId;
        delete update.$set.displayCustomer;
        update.$unset = {...previousUnset, customer: '', displayCustomer: ''};
      }
    }
  });
};
