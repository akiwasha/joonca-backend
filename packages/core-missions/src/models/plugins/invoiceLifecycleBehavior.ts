import {wardenQueue} from '@joonca/service-warden';
import type {Invoice, User} from '@joonca/typings';
import assert from 'assert';
import createError from 'http-errors';
import log, {chalkString} from 'src/utils/logger';
import {Model} from '@mongozest/core';

export const invoiceLifecycleBehavior = <TSchema extends Invoice = Invoice>(model: Model<TSchema>) => {
  const Invoice = model;
  model.post('insert', async (doc: TSchema) => {
    const {_sid: invoiceSid} = doc;
    await wardenQueue.add('generateInvoicePdf', {invoiceSid});
  });

  model.addStatics({
    toHtml: async (invoiceSid: string, user: User) => {
      assert(invoiceSid, 'Missing required `invoiceSid`');
      assert(user && user._id, 'Missing required `user._id`');
      const {_id: userId, username} = user;
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(username)}) is viewing invoice=${chalkString(
          invoiceSid
        )}`
      );
      // @TODO Use session?
      const invoice = await Invoice.findOne({_sid: invoiceSid});
      if (!invoice) {
        throw createError(404);
      }
      // @TODO
      d({invoice});
      return '<html><body><div>Hello World</div></body></html>';
    }
  });
};
