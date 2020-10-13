import {requireAdminUser} from '@joonca/utils-auth';
import {Router as createRouter} from 'express';
import asyncHandler from 'express-async-handler';
import {isArray, isEmpty, isPlainObject, isUndefined} from 'lodash';
import {UpdateQuery} from 'mongodb';
import {reduceWorkPeriodsDetails} from 'src/models/plugins';
import type {Enrollment, Timesheet, Position, Invoice, Mission} from '@joonca/typings';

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
      if (mission.ofMultipleDates) {
        Object.assign(update.$rename, {ofMultipleDates: 'hasMultipleDates'});
      }
      if (isUndefined(mission.hasFlexibleHours)) {
        Object.assign(update.$set, {hasFlexibleHours: false});
      }
      // Apply update
      const cleanUpdate = cleanUpdateQuery<Mission>(update);
      if (isEmpty(cleanUpdate)) {
        return soFar;
      }
      return soFar.concat(await missionModel.updateOne({_id: timesheet._id}, cleanUpdate));
    }, Promise.resolve([]));
    res.json({ok: 1, n: updates.length});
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
        const prevBlames = (timesheet.workBlames as unknown) as Record<string, boolean>;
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
      // Apply update
      const cleanUpdate = cleanUpdateQuery<Timesheet>(update);
      if (isEmpty(cleanUpdate)) {
        return soFar;
      }
      return soFar.concat(await TimesheetModel.updateOne({_id: timesheet._id}, cleanUpdate));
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
        const prevBlames = (enrollment.blames as unknown) as Record<string, boolean>;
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

// router.post(
//   '/admin/positions/migration/1',
//   requireAdminUser,
//   asyncHandler(async (req, res) => {
//     const {mongo: db} = req.app.locals;
//     const PositionModel = db.model('Position');
//     const results = (await PositionModel.find({})) as Position[];
//     const updates = await results.reduce(async (asyncSoFar, position) => {
//       const soFar = await asyncSoFar;
//       const update: UpdateQuery<Position> = {$set: {}, $unset: {}, $rename: {}};
//       // Check migrations
//       if (isUndefined(position.designation)) {
//         Object.assign(update.$set, {designation: 'foo'});
//       }
//       // Apply update
//       const cleanUpdate = cleanUpdateQuery<Position>(update);
//       if (isEmpty(cleanUpdate)) {
//         return soFar;
//       }
//       return soFar.concat(await PositionModel.updateOne({_id: position._id}, cleanUpdate));
//     }, Promise.resolve([]));
//     res.json({ok: 1, n: updates.length});
//   })
// );
