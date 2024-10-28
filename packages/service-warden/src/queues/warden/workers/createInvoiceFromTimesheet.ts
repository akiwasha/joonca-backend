import {ordersQueue as ivalisOrdersQueues} from '@joonca/bridge-ivalis';
import assert from 'assert';
import Big from 'big.js';
import {Job} from 'bull';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import {get, pick} from 'lodash';
import {createInvoice, getTimesheet, getCustomer} from 'src/api/joonca';
import {generateDocumentNumber, getStartOfDay, translateInvoiceExtraLinesLabels} from 'src/utils';
import {calculateExpenseTotals} from '@joonca/core-missions/src/utils/mission';
import {getNomenclatureLabel} from '@joonca/core-missions/src/utils/nomenclature';
import {ExpenseItem} from '@joonca/typings';

export const createInvoiceFromTimesheet = async (job: Job) => {
  const {data} = job;
  const {timesheetSid, customNumber} = data;
  assert(timesheetSid, `Missing timesheetSid in job data`);
  const timesheet = await getTimesheet(timesheetSid, {
    population: {
      enrollment: 1,
      mission: 1,
      organization: 1,
      position: 1,
      user: 1,
      worker: 1,
      orderForm: 1,
      expenseReport: 1
    }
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
    orderForm,
    expenseReport
    // dayCount = 1,
    // monthCount = 1
  } = timesheet;

  let taxPercent = 0;
  let taxAmount = 0;

  if (worker?.legalEntity?.vatCollector) {
    taxPercent = 20.0;
  }

  const expenses = expenseReport?.expenseItems
    ?.filter((expense: ExpenseItem) => expense.isApproved)
    .map((expense: ExpenseItem) => {
      return pick(
        expense,
        'label',
        'quantity',
        'price',
        'vatApplicable',
        'taxPercent',
        'taxAmount',
        'totalAmount',
        'totalAmountIncludingTaxes'
      );
    });
  const invoiceExtraLines = [...(mission.invoiceExtraLines ?? []), ...(expenses ?? [])];
  const translatedInvoiceExtraLines = translateInvoiceExtraLinesLabels(invoiceExtraLines);

  const extraLinesTotalAmount = calculateExpenseTotals(invoiceExtraLines, 'totalAmount');
  const extraLinesTaxAmount = calculateExpenseTotals(invoiceExtraLines, 'taxAmount');
  const extraLinesTotalAmountIncludingTaxes = calculateExpenseTotals(invoiceExtraLines, 'totalAmountIncludingTaxes');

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
  const {startsAt, endsAt} = mission;
  const startsAtDate = dayjs.utc(startsAt).format('DD/MM/YYYY');
  const startHour = dayjs.utc(startsAt).format('HH:mm');
  const endsAtDate = dayjs.utc(endsAt).format('DD/MM/YYYY');
  const endHour = dayjs.utc(endsAt).format('HH:mm');

  const formattedPeriod =
    startsAtDate === endsAtDate
      ? `le ${startsAtDate} de ${startHour} à ${endHour} (durée: ${mission.hourCount} h)`
      : `du ${startsAtDate} à ${startHour} au ${endsAtDate} à ${endHour} (durée: ${mission.hourCount} h)`;
  const description = `Mission se déroulant ${formattedPeriod} comme ${position.name}`;

  let customer;
  if (mission.isPerformedForCustomer && mission.customer && mission.displayCustomer.onInvoice) {
    const customerData = await getCustomer(mission.customer);
    customer = {name: customerData?.name};
  }

  const invoiceData = {
    mission: pick(
      mission,
      'internalReference',
      '_sid',
      'internalTitle',
      'hourCount',
      'startsAt',
      'endsAt',
      'isCarrefourMission',
      'isLocationApproximate',
      'isRemote',
      'nomenclature',
      'place',
      'supportPhoneNumber',
      'supportEmail'
    ),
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

  const invoiceNumber = await generateDocumentNumber(worker._id, 'invoice');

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
    ...(invoiceExtraLines.length > 0 && {invoiceExtraLines: translatedInvoiceExtraLines}),
    ...(customer && {customer}),
    ...(mission.nomenclature && {nomenclature: getNomenclatureLabel(mission.nomenclature)})
  };

  const {_sid} = await createInvoice(invoiceInput);

  const {provider} = timesheet;
  if (provider === 'ivalis') {
    await ivalisOrdersQueues.add('publishInvoiceToIvalis', {invoiceSid: _sid});
  }

  return {ok: 1, n: 1, value: {_sid}};
};
