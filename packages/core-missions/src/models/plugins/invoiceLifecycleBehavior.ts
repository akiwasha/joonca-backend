import {wardenQueue} from '@joonca/service-warden';
import type {Client, Invoice, Organization, User} from '@joonca/typings';
import {Model} from '@mongozest/core';
import assert from 'assert';
import createError from 'http-errors';
import log, {chalkString} from 'src/utils/logger';

export const invoiceLifecycleBehavior = (model: Model<Invoice>): void => {
  const Invoice = model;
  model.post('insert', async (_operation, document) => {
    const {_sid: invoiceSid, isManuallyEdited} = document;
    if (isManuallyEdited) {
      return;
    }
    await wardenQueue.add('generateInvoicePdf', {invoiceSid});
  });

  model.post('updateOne', async (_operation, _filter, update) => {
    if (update.$set && update.$set.status) {
      if (update.$set.status !== 'submitted') {
        return;
      }
      const doc = await model.findOne(_filter, {projection: {status: 1, isManuallyEdited: 1, _sid: 1}});
      if (!doc || doc.status !== 'submitted' || !doc.isManuallyEdited) {
        return;
      }
      const invoiceSid = doc._sid;
      await wardenQueue.add('generateInvoicePdf', {invoiceSid});
    }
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
      // d({invoice});
      return '<html><body><div>Hello World</div></body></html>';
    },
    create: async (user: User) => {
      assert(user && user._id && user.client, 'Missing required `user._id`');
      const {_id: userId, client} = user;
      const {organization: organizationId} = client as Client;
      const Organization = model.otherModel<Organization>('Organization');
      log.info(
        `User with id=${chalkString(userId)} (user.username=${chalkString(
          user.username
        )}) is creating invoice with editor`
      );
      const organization = await Organization.findOne({_id: organizationId});
      const defaultInvoiceData = {
        mission: {
          internalReference: '',
          _sid: '',
          internalTitle: '',
          hourCount: 0,
          startsAt: '',
          endsAt: '',
          isRemote: false,
          place: {address: ''},
          supportPhoneNumber: '',
          supportEmail: ''
        },
        organization,
        // organization: {
        //   name: '',
        //   contactEmail: '',
        //   legal: {name: '', number: ''},
        //   address: {firstLine: '', secondLine: '', postalCode: '', locality: '', country: ''}
        // },
        user: {firstName: '', lastName: ''},
        worker: {_sid: '', bankAccount: {iban: ''}, homePlace: '', legalEntity: {isVerified: false}},
        orderForm: {number: ''},
        locals: {formattedDate: ''}
      };
      const invoice = await Invoice.insertOne({
        organization: organizationId!,
        user: userId,
        isManuallyEdited: true,
        amountExcludingTaxes: 0,
        taxAmount: 0,
        totalAmountIncludingTaxes: 0,
        data: defaultInvoiceData
      });
      return invoice;
    }
  });
};
