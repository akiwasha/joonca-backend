import type {Enrollment, Invoice, Mission, Timesheet, Worker} from '@joonca/typings';
import {requireAdminUser} from '@joonca/utils-auth';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import {isArray, isEmpty, isPlainObject, isUndefined, startCase} from 'lodash';
import {UpdateQuery} from 'mongodb';
import {getFlexibleCounts, reduceDateSlotsDetails, reduceWorkPeriodsDetails} from 'src/models/plugins';
import {wardenQueue} from '@joonca/service-warden';

const isDefined = (maybeDefined: unknown) => typeof maybeDefined !== 'undefined';

const router = createRouter();
export default router;

const cleanUpdateQuery = <T>(update: UpdateQuery<T>) =>
  Object.keys(update).reduce<UpdateQuery<T>>((soFar, key) => {
    const op = key as keyof UpdateQuery<T>;
    if (!isEmpty(update[op])) {
      soFar[op] = update[op];
    }
    return soFar;
  }, {} as UpdateQuery<T>);

router.post(
  '/admin/missions/migration/1',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const missionModel = db.model('Mission');
    const results = (await missionModel.find({})) as Mission[];
    const updates = await results.reduce(async (asyncSoFar, mission) => {
      const soFar = await asyncSoFar;
      const update: UpdateQuery<Mission> = {$set: {}, $unset: {}, $rename: {}};
      // Check migrations
      if (isDefined(mission.ofMultipleDates)) {
        Object.assign(update.$rename, {ofMultipleDates: 'hasMultipleDates'});
      }
      if (isUndefined(mission.hasFlexibleHours)) {
        Object.assign(update.$set, {hasFlexibleHours: false});
      }
      if (isUndefined(mission.estimatedFlexibleHours)) {
        Object.assign(update.$set, {estimatedFlexibleHours: 0});
      }
      if (isUndefined(mission.estimatedDriftHours)) {
        Object.assign(update.$set, {estimatedDriftHours: 0});
      }
      if (isUndefined(mission.ofVariableDuration)) {
        Object.assign(update.$set, {ofVariableDuration: mission.estimatedDriftHours > 0});
      }
      if (!mission.placeDetails || !mission.place.address) {
        const [storeBrand = '', storeName = ''] = mission.internalTitle!.split(' - ');
        Object.assign(update.$set, {
          placeDetails: `La mission a lieu au magasin "${startCase(storeBrand.toLowerCase())}" à "${startCase(
            storeName.toLowerCase()
          )}"`
        });
      }
      // Apply update
      const cleanUpdate = cleanUpdateQuery<Mission>(update);
      if (isEmpty(cleanUpdate)) {
        return soFar;
      }
      try {
        const result = await missionModel.updateOne({_id: mission._id}, cleanUpdate);
        return soFar.concat(result);
      } catch (err) {
        // d({cleanUpdate, mission});
        throw err;
      }
    }, Promise.resolve([]));
    res.json({ok: 1, n: updates.length});
  })
);

router.post(
  '/admin/missions/migration/2',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const missionModel = db.model('Mission');
    const results = (await missionModel.find({isClosed: false})) as Mission[];
    results.reduce(async (promiseSoFar, {_sid}) => {
      const soFar = await promiseSoFar;
      soFar[_sid] = await wardenQueue.add('geocodeIvalisMissionPlace', {missionSid: _sid});
      return soFar;
    }, Promise.resolve({}));
    res.json({ok: 1, n: results.length});
  })
);

// minuteCount (should have been done earlier...) and isRemote migration
router.post(
  '/admin/missions/migration/3',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const missionModel = db.model('Mission');
    const missions = (await missionModel.find()) as Mission[];
    const updatedMissions = [];
    const missionsWithoutMinuteCount = [];
    const updatedMinuteCounts = [];
    for (const mission of missions) {
      const update: UpdateQuery<Worker> = {$set: {}};

      if (isUndefined(mission.minuteCount)) {
        missionsWithoutMinuteCount.push(mission);
        const {_startsAt, _endsAt, ...dateSlotCounts} = reduceDateSlotsDetails(mission.dateSlots);
        const {minuteCount} = mission.hasFlexibleHours
          ? getFlexibleCounts(mission.estimatedFlexibleHours)
          : dateSlotCounts;
        updatedMinuteCounts.push(minuteCount);
        Object.assign(update.$set, {minuteCount});
      }
      if (isUndefined(mission.isRemote)) {
        Object.assign(update.$set, {isRemote: false});
      }
      const cleanUpdate = cleanUpdateQuery<Mission>(update);
      if (!isEmpty(cleanUpdate)) {
        updatedMissions.push(mission);
        await missionModel.updateOne({_id: mission._id}, cleanUpdate);
      }
    }
    res.json({
      ok: 1,
      n: missions.length,
      nUpdated: updatedMissions.length,
      updatedMissions,
      missionsWithoutMinuteCount,
      updatedMinuteCounts
    });
  })
);

router.post(
  '/admin/timesheets/migration/1',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const TimesheetModel = db.model('Timesheet');
    const results = (await TimesheetModel.find({})) as Timesheet[];
    const updates = await results.reduce(async (asyncSoFar, timesheet) => {
      const soFar = await asyncSoFar;
      const update: UpdateQuery<Timesheet> = {$set: {}, $unset: {}, $rename: {}};
      // Check migrations
      if (isUndefined(timesheet.wasFullfilled)) {
        Object.assign(update.$set, {wasFullfilled: true});
      }
      if (timesheet.workHours) {
        const details = reduceWorkPeriodsDetails(timesheet.workPeriods);
        Object.assign(update.$set, details);
        Object.assign(update.$unset, {workHours: 1});
      }
      if (timesheet.workBlames && isPlainObject(timesheet.workBlames)) {
        const prevBlames = timesheet.workBlames as unknown as Record<string, boolean>;
        const nextBlames = Object.keys(prevBlames).reduce<string[]>((soFar, key) => {
          if (prevBlames[key]) {
            return soFar.concat(key);
          }
          return soFar;
        }, []);
        Object.assign(update.$set, {blames: nextBlames, wasBlacklisted: !!prevBlames.wasBlacklisted});
        Object.assign(update.$unset, {workBlames: 1});
      }
      if (timesheet.workBlames && isArray(timesheet.workBlames)) {
        Object.assign(update.$rename, {workBlames: 'blames'});
      }
      if (timesheet.status && timesheet.status === 'created') {
        Object.assign(update.$set, {status: 'submitted'});
      }
      if (timesheet.statusHistory.some(({status}) => status === 'created')) {
        timesheet.statusHistory.forEach(({status}, index) => {
          if (status === 'created') {
            Object.assign(update.$set, {[`statusHistory.${index}.status`]: 'submitted'});
          }
        });
      }
      // Apply update
      const cleanUpdate = cleanUpdateQuery<Timesheet>(update);
      if (isEmpty(cleanUpdate)) {
        return soFar;
      }
      try {
        const result = await TimesheetModel.updateOne({_id: timesheet._id}, cleanUpdate);
        return soFar.concat(result);
      } catch (err) {
        throw err;
      }
    }, Promise.resolve([]));
    res.json({ok: 1, n: updates.length});
  })
);

router.post(
  '/admin/enrollments/migration/1',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const EnrollmentModel = db.model('Enrollment');
    const results = (await EnrollmentModel.find({})) as Enrollment[];
    const updates = await results.reduce(async (asyncSoFar, enrollment) => {
      const soFar = await asyncSoFar;
      const update: UpdateQuery<Enrollment> = {$set: {}, $unset: {}, $rename: {}};
      // Check migrations
      if (isUndefined(enrollment.wasFullfilled)) {
        Object.assign(update.$set, {wasFullfilled: enrollment.status !== 'deserted', wasBlacklisted: false});
      }
      if (enrollment.providerBadgeNumber) {
        Object.assign(update.$set, {badgeNumber: enrollment.providerBadgeNumber});
        Object.assign(update.$unset, {providerBadgeNumber: 1});
      }
      if (enrollment.blames && isPlainObject(enrollment.blames)) {
        const prevBlames = enrollment.blames as unknown as Record<string, boolean>;
        const nextBlames = Object.keys(prevBlames).reduce<string[]>((soFar, key) => {
          if (prevBlames[key]) {
            return soFar.concat(key);
          }
          return soFar;
        }, []);
        Object.assign(update.$set, {blames: nextBlames});
      }
      // Apply update
      const cleanUpdate = cleanUpdateQuery<Enrollment>(update);
      if (isEmpty(cleanUpdate)) {
        return soFar;
      }
      return soFar.concat(await EnrollmentModel.updateOne({_id: enrollment._id}, cleanUpdate));
    }, Promise.resolve([]));
    res.json({ok: 1, n: updates.length});
  })
);

router.post(
  '/admin/invoices/migration/1',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const InvoiceModel = db.model('Invoice');
    const results = (await InvoiceModel.find({})) as Invoice[];
    const updates = await results.reduce(async (asyncSoFar, invoice) => {
      const soFar = await asyncSoFar;
      const update: UpdateQuery<Invoice> = {$set: {}, $unset: {}, $rename: {}};
      // Check migrations
      if (isUndefined(invoice.status)) {
        Object.assign(update.$set, {status: 'submitted', statusRole: 'admin', updatedBy: invoice.createdBy});
        // Object.assign(update.$set, {status: 'submitted', statusRole: 'admin', updatedBy: invoice.createdBy});
      }

      if (!isUndefined(invoice.isDraft)) {
        Object.assign(update.$unset, {isDraft: 1});
        // Object.assign(update.$set, {status: 'submitted', statusRole: 'admin', updatedBy: invoice.createdBy});
      }
      // Apply update
      const cleanUpdate = cleanUpdateQuery<Invoice>(update);
      if (isEmpty(cleanUpdate)) {
        return soFar;
      }
      return soFar.concat(await InvoiceModel.updateOne({_id: invoice._id}, cleanUpdate));
    }, Promise.resolve([]));
    res.json({ok: 1, n: updates.length});
  })
);

/**
 * NOTICE : as old invoice api did not support orderForm and new api requires it,
 * a fake orderForm ObjectId has been added on old invoices, in order
 * for the users to be able to view their old invoices. This fake id is
 * equal to the invoice_id (see code below)
 */
router.post(
  '/admin/invoices/migration/2',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const InvoiceModel = db.model('Invoice');
    const invoices = (await InvoiceModel.find({})) as Invoice[];
    const migratedInvoices = [] as Invoice[];
    for (const invoice of invoices) {
      const update: UpdateQuery<Worker> = {$set: {}, $unset: {}};
      if (isUndefined(invoice.vatCollector)) {
        Object.assign(update.$set, {vatCollector: false});
      }
      if (isUndefined(invoice.items[0].taxAmount)) {
        // previous api was for auto entrepeneurs not collecting VAT
        Object.assign(update.$set, {items: [{...invoice.items[0], taxAmount: 0}]});
      }
      if (isUndefined(invoice.totalAmountIncludingTaxes)) {
        // previous api was for auto entrepeneurs not collecting VAT so amounts are the same
        Object.assign(update.$set, {totalAmountIncludingTaxes: invoice.amount});
      }
      if (isUndefined(invoice.orderForm)) {
        Object.assign(update.$set, {orderForm: invoice._id, 'data.orderForm.number': ''});
      }
      const cleanUpdate = cleanUpdateQuery<Invoice>(update);
      if (!isEmpty(cleanUpdate)) {
        migratedInvoices.push(invoice);
        await InvoiceModel.updateOne({_id: invoice._id}, cleanUpdate);
      }
    }
    res.json({
      ok: 1,
      invoicesTotal: invoices.length,
      migratedInvoices: migratedInvoices.length
    });
  })
);

router.post(
  '/admin/workers/migration/1',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const WorkerModel = db.model('Worker');
    const workers = (await WorkerModel.find({}, {projection: {legalIdentity: 1}})) as Worker[];
    const allWorkersWithIdentity = [];
    const workersToMigrate = [];
    for (const worker of workers) {
      if (!isUndefined(worker.legalIdentity)) {
        allWorkersWithIdentity.push(worker);
        if (isUndefined(worker.legalIdentity.document.recto)) {
          workersToMigrate.push(worker);

          const update: UpdateQuery<Worker> = {$set: {}, $unset: {}};
          const documentUri = worker.legalIdentity.document;
          Object.assign(update.$set, {'legalIdentity.document': {recto: documentUri, type: 'passport'}});

          const cleanUpdate = cleanUpdateQuery<Worker>(update);
          if (!isEmpty(cleanUpdate)) {
            await WorkerModel.updateOne({_id: worker._id}, cleanUpdate);
          }
        }
      }
    }
    res.json({
      ok: 1,
      n: workers.length,
      allWorkersWithIdentity,
      workersToMigrate
    });
  })
);

router.post(
  '/admin/workers/migration/2',
  requireAdminUser,
  asyncHandler(async (req, res) => {
    const {mongo: db} = req.app.locals;
    const WorkerModel = db.model('Worker');
    const workers = (await WorkerModel.find({}, {projection: {legalEntity: 1}})) as Worker[];
    const allWorkersWithEntity = [];
    const workersToMigrate = [];
    const workerWithOtherStatusToMigrate = [];
    for (const worker of workers) {
      if (!isUndefined(worker.legalEntity)) {
        allWorkersWithEntity.push(worker);
        if (isUndefined(worker.legalEntity.formCode)) {
          workersToMigrate.push(worker);

          if (worker.legalEntity.form === 'AE') {
            const update: UpdateQuery<Worker> = {$set: {}, $unset: {}};
            const initialNumberDate = worker.legalEntity.numberDate;
            Object.assign(update.$set, {
              'legalEntity.formCode': '1000',
              'legalEntity.form': 'Entrepreneur individuel',
              'legalEntity.numberDate': initialNumberDate
            });

            const cleanUpdate = cleanUpdateQuery<Worker>(update);
            if (!isEmpty(cleanUpdate)) {
              await WorkerModel.updateOne({_id: worker._id}, cleanUpdate);
            }
          } else {
            workerWithOtherStatusToMigrate.push(worker);
          }
        }
      }
    }
    res.json({
      ok: 1,
      n: workers.length,
      allWorkersWithEntity,
      workersToMigrate,
      workerWithOtherStatusToMigrate
    });
  })
);
