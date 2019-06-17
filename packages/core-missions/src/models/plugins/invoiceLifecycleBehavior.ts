import {wardenQueue} from '@joonca/service-warden';
import assert from 'assert';

import log, {chalkString} from '@joonca/utils-logger';
import createError from 'http-errors';

export default function invoiceLifecycleBehavior<TSchema>(model: Model) {
  const Invoice = model;
  model.post('insert', async (doc: TSchema) => {
    const {_sid: invoiceSid} = doc;
    await wardenQueue.add('generateInvoicePdf', {invoiceSid});
  });

  model.addStatics({
    toHtml: async (invoiceSid: string, user: {[s: string]: any}) => {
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
      d({invoice});
      return '<html><body><div>Hello World</div></body></html>';
    }
  });
}
