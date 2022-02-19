import {ordersQueue as ivalisOrdersQueues} from '@joonca/bridge-ivalis';
import assert from 'assert';
import Big from 'big.js';
import {Job} from 'bull';
import dayjs from 'dayjs';
import 'dayjs/locale/fr';
import {get, pick} from 'lodash';
import {createInvoice, getTimesheet} from 'src/api/joonca';
import {getStartOfDay} from 'src/utils';

export const createInvoiceFromTimesheet = async (job: Job) => {
  const {id, name: jobName, data} = job;
  const {timesheetSid} = data;
  assert(timesheetSid, `Missing timesheetSid in job data`);
  const timesheet = await getTimesheet(timesheetSid, {
    population: {enrollment: 1, mission: 1, organization: 1, position: 1, user: 1, worker: 1}
  });
  assert(timesheet, `Timesheet with _sid=${timesheetSid} not found`);

  const {
    enrollment,
    mission,
    organization,
    position,
    user,
    worker,
    minuteCount
    // dayCount = 1,
    // monthCount = 1
  } = timesheet;

  const taxPercent = 0;
  const taxAmount = 0;

  let totalAmount;
  let items;
  if (mission.salaryType === 'hourly') {
    const {salary: amount} = mission;
    const quantity = new Big(minuteCount).div(60).round(2);
    totalAmount = quantity.times(new Big(amount)).round(2).toString();
    const totalAmountIncludingTaxes = totalAmount;
    items = [
      {
        description: `${position.name}: heures de travail réalisées`,
        quantity: quantity.toString(),
        amount,
        taxPercent,
        totalAmount,
        totalAmountIncludingTaxes
      }
    ];
  } else if (mission.salaryType === 'daily') {
    const {salary: amount} = mission;
    const quantity = new Big(minuteCount).div(60 * 7).round(2);
    totalAmount = quantity.times(new Big(amount)).round(2).toString();
    const totalAmountIncludingTaxes = totalAmount;
    items = [
      {
        description: `${position.name}: jours de travail réalisées`,
        quantity: quantity.toString(),
        amount,
        taxPercent,
        totalAmount,
        totalAmountIncludingTaxes
      }
    ];
  } else if (mission.salaryType === 'monthly') {
    const {salary: amount} = mission;
    const quantity = new Big(minuteCount).div(60 * 7 * 35).round(2);
    totalAmount = quantity.times(new Big(amount)).round(2).toString();
    const totalAmountIncludingTaxes = totalAmount;
    items = [
      {
        description: `${position.name}: mois de travail réalisées`,
        quantity: quantity.toString(),
        amount,
        taxPercent,
        totalAmount,
        totalAmountIncludingTaxes
      }
    ];
  } else if (mission.salaryType === 'flat') {
    const {salary: amount} = mission;
    const quantity = 1;
    totalAmount = new Big(amount).round(2).toString();
    const totalAmountIncludingTaxes = totalAmount;
    items = [
      {
        description: `${position.name}: forfait`,
        quantity: quantity.toString(),
        amount,
        taxPercent,
        totalAmount,
        totalAmountIncludingTaxes
      }
    ];
  } else {
    throw new Error(`Unexpected salaryType=${mission.salaryType}`);
  }

  const date = getStartOfDay();
  const {startsAt, endsAt, place} = mission;
  const startsAtDate = dayjs.utc(startsAt).format('DD/MM/YYYY');
  const endsAtDate = dayjs.utc(endsAt).format('DD/MM/YYYY');

  const formattedPeriod = startsAtDate === endsAtDate ? `le ${startsAtDate}` : `du ${startsAtDate} au ${endsAtDate}`;
  const description = `Mission réalisée ${formattedPeriod} comme ${position.name} à ${place.locality} (${place.postalCode})`;

  const invoiceData = {
    mission: pick(mission, 'internalReference'),
    organization: pick(organization, 'name', 'contactEmail', 'legal', 'address'),
    user: pick(user, 'firstName', 'lastName'),
    worker: pick(worker, '_sid', 'bankAccount', 'legalEntity.number', 'homePlace'),
    locals: {
      formattedDate: dayjs(date).locale('fr').format('D MMMM YYYY') // LL
    }
  };

  assert(mission.isClosed, 'Mission should be closed');
  assert(enrollment.isClosed, 'Enrollment should be closed');
  assert(get(worker, 'legalEntity.isVerified', false), 'Worker legal entity should be verified');
  assert(get(worker, 'bankAccount.iban', false), 'Worker bank account should be set');
  const number = `${dayjs().format('YYMMDD')}${id}`;

  const invoiceInput = {
    enrollment: enrollment._id,
    mission: mission._id,
    organization: organization._id,
    position: position._id,
    user: user._id,
    worker: worker._id,
    timesheet: timesheet._id,

    status: 'submitted',
    number,
    date,
    amount: totalAmount,
    amountExcludingTaxes: totalAmount,
    taxPercent,
    taxAmount,

    periodStartsAt: startsAt,
    periodEndsAt: endsAt,
    description,
    items,
    data: invoiceData
  };

  const {_sid} = await createInvoice(invoiceInput);

  const {provider} = timesheet;
  if (provider === 'ivalis') {
    await ivalisOrdersQueues.add('publishInvoiceToIvalis', {invoiceSid: _sid});
  }

  return {ok: 1, n: 1, value: {_sid}};
};
