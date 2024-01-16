import {ordersQueue as ivalisOrdersQueues} from '@joonca/bridge-ivalis';
import assert from 'assert';
import Big from 'big.js';
import {Job} from 'bull';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import {get, pick} from 'lodash';
import {createInvoice, getTimesheet, fetchInvoices, getCustomer} from 'src/api/joonca';
import {getStartOfDay} from 'src/utils';
import {calculateInvoiceExtraLineTotals} from '@joonca/core-missions/src/utils/mission';

export const createInvoiceFromTimesheet = async (job: Job) => {
  const {data} = job;
  const {timesheetSid, customNumber} = data;
  assert(timesheetSid, `Missing timesheetSid in job data`);
  const timesheet = await getTimesheet(timesheetSid, {
    population: {enrollment: 1, mission: 1, organization: 1, position: 1, user: 1, worker: 1, orderForm: 1}
  });
  assert(timesheet, `Timesheet with _sid=${timesheetSid} not found`);

  const {
    enrollment,
    mission,
    organization,
    position,
    user,
    worker,
    minuteCount,
    orderForm
    // dayCount = 1,
    // monthCount = 1
  } = timesheet;

  let taxPercent = 0;
  let taxAmount = 0;

  if (worker?.legalEntity?.vatCollector) {
    taxPercent = 20.0;
  }

  const extraLinesTotalAmount = calculateInvoiceExtraLineTotals(mission.invoiceExtraLines, 'totalAmount');
  const extraLinesTaxAmount = calculateInvoiceExtraLineTotals(mission.invoiceExtraLines, 'taxAmount');
  const extraLinesTotalAmountIncludingTaxes = calculateInvoiceExtraLineTotals(
    mission.invoiceExtraLines,
    'totalAmountIncludingTaxes'
  );

  let totalAmount;
  let totalAmountIncludingTaxes;
  let items;
  if (mission.salaryType === 'hourly') {
    const {salary: amount} = mission;
    const quantity = new Big(minuteCount).div(60).round(2);
    totalAmount = quantity.times(new Big(amount)).round(2);
    taxAmount = Number(totalAmount.times(taxPercent).div(100).round(2));
    totalAmountIncludingTaxes = Number(totalAmount.add(taxAmount));
    items = [
      {
        description: `${position.name}: heure(s) de travail réalisée(s)`,
        quantity: Number(quantity),
        amount,
        taxPercent,
        taxAmount,
        totalAmount: Number(totalAmount),
        totalAmountIncludingTaxes
      }
    ];
  } else if (mission.salaryType === 'daily') {
    const {salary: amount} = mission;
    const quantity = new Big(minuteCount).div(60 * 7).round(2);
    totalAmount = quantity.times(new Big(amount)).round(2);
    taxAmount = Number(totalAmount.times(taxPercent).div(100).round(2));
    totalAmountIncludingTaxes = Number(totalAmount.add(taxAmount));
    items = [
      {
        description: `${position.name}: jour(s) de travail réalisé(s)`,
        quantity: Number(quantity),
        amount,
        taxPercent,
        taxAmount,
        totalAmount: Number(totalAmount),
        totalAmountIncludingTaxes
      }
    ];
  } else if (mission.salaryType === 'monthly') {
    const {salary: amount} = mission;
    const quantity = new Big(minuteCount).div(60 * 7 * 35).round(2);
    totalAmount = quantity.times(new Big(amount)).round(2);
    taxAmount = Number(totalAmount.times(taxPercent).div(100).round(2));
    totalAmountIncludingTaxes = Number(totalAmount.add(taxAmount));
    items = [
      {
        description: `${position.name}: mois de travail réalisé(s)`,
        quantity: Number(quantity),
        amount,
        taxPercent,
        taxAmount,
        totalAmount: Number(totalAmount),
        totalAmountIncludingTaxes
      }
    ];
  } else if (mission.salaryType === 'flat') {
    const {salary: amount} = mission;
    const quantity = 1;
    totalAmount = new Big(amount).round(2);
    taxAmount = Number(totalAmount.times(taxPercent).div(100).round(2));
    totalAmountIncludingTaxes = Number(totalAmount.add(taxAmount));
    items = [
      {
        description: `${position.name}: forfait`,
        quantity: Number(quantity),
        amount,
        taxPercent,
        taxAmount,
        totalAmount: Number(totalAmount),
        totalAmountIncludingTaxes
      }
    ];
  } else {
    throw new Error(`Unexpected salaryType=${mission.salaryType}`);
  }

  const date = getStartOfDay();
  const {startsAt, endsAt, isRemote} = mission;
  const startsAtDate = dayjs.utc(startsAt).format('DD/MM/YYYY');
  const endsAtDate = dayjs.utc(endsAt).format('DD/MM/YYYY');
  const location = isRemote ? '' : `à ${mission.place.locality} (${mission.place.postalCode})`;

  const formattedPeriod = startsAtDate === endsAtDate ? `le ${startsAtDate}` : `du ${startsAtDate} au ${endsAtDate}`;
  const description = `Mission réalisée ${formattedPeriod} comme ${position.name} ${location}`;
  let customer;
  if (mission.isPerformedForCustomer && mission.customerId && mission.displayCustomer.onInvoice) {
    const customerData = await getCustomer(mission.customerId);
    customer = {name: customerData.name}

  }

  const invoiceData = {
    mission: pick(mission, 'internalReference'),
    organization: pick(organization, 'name', 'contactEmail', 'legal', 'address'),
    user: pick(user, 'firstName', 'lastName'),
    worker: pick(worker, '_sid', 'bankAccount', 'homePlace', 'legalEntity'),
    orderForm: pick(orderForm, 'number'),
    locals: {
      formattedDate: dayjs(date).locale('fr').format('D MMMM YYYY') // LL
    }
  };

  assert(mission.isClosed, 'Mission should be closed');
  assert(enrollment.isClosed, 'Enrollment should be closed');
  assert(get(worker, 'legalEntity.isVerified', false), 'Worker legal entity should be verified');
  assert(get(worker, 'bankAccount.iban', false), 'Worker bank account should be set');

  /**
   * @TODO: refactor into util
   * Generate the invoice's number with year's number + invoices number
   * First invoice of the year 2023 would be 2023-00001
   **/
  // get previous invoice
  const lastInvoice = await fetchInvoices({filter: {worker: worker._id}, sort: {createdAt: -1}, limit: 1});
  //if there are no invoices, or if previous invoice number used old api format, start from 1
  let newInvoiceNumberSuffix = 1;
  if (lastInvoice.length > 0) {
    const previousInvoiceNumber = lastInvoice[0].number;
    const usesNewApi = previousInvoiceNumber.length === 10;
    if (usesNewApi) {
      //increment suffix
      const previousInvoiceNumberSuffix = Number(previousInvoiceNumber.slice(5));
      newInvoiceNumberSuffix = previousInvoiceNumberSuffix + 1;
    }
  }
  const paddedSuffix = newInvoiceNumberSuffix.toString().padStart(5, '0');
  const invoiceNumber = `${dayjs().format('YYYY')}-${paddedSuffix}`;

  const invoiceInput = {
    enrollment: enrollment._id,
    mission: mission._id,
    organization: organization._id,
    position: position._id,
    user: user._id,
    worker: worker._id,
    timesheet: timesheet._id,
    orderForm: orderForm._id,
    status: 'submitted',
    number: invoiceNumber,
    ...(customNumber && {customNumber}),
    date,
    amount: totalAmount.plus(extraLinesTotalAmount),
    amountExcludingTaxes: totalAmount.plus(extraLinesTotalAmount),
    taxPercent,
    taxAmount: taxAmount + extraLinesTaxAmount,
    totalAmountIncludingTaxes: totalAmountIncludingTaxes + extraLinesTotalAmountIncludingTaxes,
    periodStartsAt: startsAt,
    periodEndsAt: endsAt,
    description,
    items,
    data: invoiceData,
    vatCollector: worker?.legalEntity?.vatCollector ?? false,
    ...(mission.invoiceExtraLines && {invoiceExtraLines: mission.invoiceExtraLines}),
    ...(customer && {customer})
  };

  const {_sid} = await createInvoice(invoiceInput);

  const {provider} = timesheet;
  if (provider === 'ivalis') {
    await ivalisOrdersQueues.add('publishInvoiceToIvalis', {invoiceSid: _sid});
  }

  return {ok: 1, n: 1, value: {_sid}};
};
