import {wardenQueue} from '@joonca/service-warden';
import type {OrderForm, User} from '@joonca/typings';
import {Model} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import log, {chalkString} from 'src/utils/logger';

export const orderFormLifecycleBehavior = (model: Model<OrderForm>): void => {
  const OrderForm = model;
  model.post('insert', async (_operation, document) => {
    const {_sid: orderFormSid} = document;
    await wardenQueue.add('generateOrderFormPdf', {orderFormSid});
  });

  model.addStatics({
    toHtml: async (orderFormSid: string, user: User) => {
      assert(orderFormSid, 'Missing required `orderFormSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          username
        )}) is viewing orderForm=${chalkString(orderFormSid)}`
      );
      // @TODO Use session?
      const orderForm = await OrderForm.findOne({_sid: orderFormSid});
      if (!orderForm) {
        throw createError(404);
      }
      // @TODO
      // d({orderForm});
      return '<html><body><div>Hello World</div></body></html>';
    }
  });
};
