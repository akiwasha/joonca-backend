import {calculateExpenseTotals} from '@joonca/core-missions/src/utils/mission';
import {getNomenclatureLabel} from '@joonca/core-missions/src/utils/nomenclature';
import {ForeignRef, OrderForm} from '@joonca/typings';
import assert from 'assert';
import Big from 'big.js';
import {Job} from 'bull';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import {get, pick} from 'lodash';
import {createOrderForm, getCustomer, getEnrollment, updateEnrollment} from 'src/api/joonca';
import {generateDocumentNumber, getStartOfDay} from 'src/utils';
import {createTimesheetAndUpdateRelatedEntities} from '../carrefour';

export const createOrderFormAndTimesheetFromEnrollment = async (job: Job) => {
  const {data} = job;
  const {enrollmentSid, customNumber} = data;
  assert(enrollmentSid, `Missing enrollmentSid in job data`);
  const enrollment = await getEnrollment(enrollmentSid, {
    population: {mission: 1, organization: 1, position: 1, user: 1, worker: 1}
  });
  assert(enrollment, `Enrollment with _sid=${enrollmentSid} not found`);

  const {
    mission,
    organization,
    position,
    user,
    worker
    // dayCount = 1,
    // monthCount = 1
  } = enrollment;
  const {minuteCount} = mission;

  let taxPercent = 0;
  let taxAmount = 0;

  if (worker?.legalEntity?.vatCollector) {
    taxPercent = 20.0;
  }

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
        description: `${position.name}: heure(s) de travail`,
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
        description: `${position.name}: jour(s) de travail`,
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
        description: `${position.name}: mois de travail`,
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

  const orderFormData = {
    mission: pick(
      mission,
      'internalReference',
      '_sid',
      'internalTitle',
      'hourCount',
      'startsAt',
      'endsAt',
      'isLocationApproximate',
      'isRemote',
      'nomenclature',
      'place',
      'supportPhoneNumber',
      'supportEmail',
      'channel',
      'meetingUrl'
    ),
    organization: pick(organization, 'name', 'contactEmail', 'legal', 'address'),
    user: pick(user, 'firstName', 'lastName', 'email', 'phoneNumber'),
    worker: pick(worker, '_sid', 'bankAccount', 'legalEntity.number', 'homePlace'),
    locals: {
      formattedDate: dayjs(date).locale('fr').format('D MMMM YYYY') // LL
    }
  };
  const invoiceExtraLines = mission.invoiceExtraLines ?? [];
  const extraLinesTotalAmount = calculateExpenseTotals(invoiceExtraLines, 'totalAmount');
  const extraLinesTaxAmount = calculateExpenseTotals(invoiceExtraLines, 'taxAmount');
  const extraLinesTotalAmountIncludingTaxes = calculateExpenseTotals(invoiceExtraLines, 'totalAmountIncludingTaxes');

  assert(!mission.isClosed, 'Mission should not be closed');
  assert(!enrollment.isClosed, 'Enrollment should not be closed');
  assert(get(worker, 'legalEntity.isVerified', false), 'Worker legal entity should be verified');
  assert(get(worker, 'bankAccount.iban', false), 'Worker bank account should be set');

  const orderFormNumber = await generateDocumentNumber(worker._id, 'orderForm');

  const orderFormInput = {
    enrollment: enrollment._id,
    mission: mission._id,
    organization: organization._id,
    position: position._id,
    user: user._id,
    worker: worker._id,
    amount: totalAmount.plus(extraLinesTotalAmount),
    amountExcludingTaxes: totalAmount.plus(extraLinesTotalAmount),
    data: orderFormData,
    date,
    description,
    items,
    number: orderFormNumber,
    periodStartsAt: startsAt,
    periodEndsAt: endsAt,
    status: 'submitted',
    taxPercent,
    taxAmount: taxAmount + extraLinesTaxAmount,
    totalAmountIncludingTaxes: totalAmountIncludingTaxes + extraLinesTotalAmountIncludingTaxes,
    vatCollector: worker?.legalEntity?.vatCollector ?? false,
    ...(invoiceExtraLines.length > 0 && {invoiceExtraLines}),
    ...(customer && {customer}),
    ...(mission.nomenclature && {nomenclature: getNomenclatureLabel(mission.nomenclature)})
  };

  const {_sid, _id: orderFormId} = await createOrderForm(orderFormInput);

  //update the enrollment with orderForm ref
  const updatedEnrollment = await updateEnrollment(enrollmentSid, {
    orderForm: orderFormId as ForeignRef<OrderForm> | undefined
  });

  //create the timesheet + update the mission/enrollment/orderForm
  await createTimesheetAndUpdateRelatedEntities(updatedEnrollment, mission);

  return {ok: 1, n: 1, value: {_sid}};
};
