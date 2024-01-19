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
        throw createError(400, 'Customer was not found');
      }
      const customer = customerData._id;
      delete document.customerId;

      document.customer = customer;
    }
  });

  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set) {
      const {customerId, customPosition, designation, ...otherProps} = update.$set;
      delete update.$set.customerId;
      if (update.$set.isPerformedForCustomer) {
        assert(customerId, 'customerId is required');
        const customerData = await customerModel.findBySid(customerId);
        if (!customerData) {
          throw createError(400, 'Customer was not found');
        }
        const customer = customerData._id;
        update.$set = {...otherProps, customer};
      }
      if (update.$set.isPerformedForCustomer === false) {
        const previousUnset = update.$unset;
        delete update.$set.customer;
        delete update.$set.customerId;
        delete update.$set.displayCustomer;
        update.$unset = {...previousUnset, customer: '', displayCustomer: ''};
      }
    }
  });
};
