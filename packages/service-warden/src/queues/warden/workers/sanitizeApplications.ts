import {Application, Mission} from '@joonca/typings';
import assert from 'assert';
import {Job} from 'bull';
import 'dayjs/locale/fr';
import {groupBy, isEqual, keyBy, toString, uniq} from 'lodash';
import {fetchApplications, fetchEnrollments, fetchMissions, updateApplication} from 'src/api/joonca';

const getDateTime = (date: string | Date | number) => new Date(date).getTime();

type HasMissionOverlapParam = Pick<Mission, 'startsAt' | 'endsAt'>;
const hasMissionOverlap = (baseMission: HasMissionOverlapParam, mission: HasMissionOverlapParam): boolean => {
  const baseStartsAt = getDateTime(baseMission.startsAt);
  const baseEndsAt = getDateTime(baseMission.endsAt);
  const startsAt = getDateTime(mission.startsAt);
  const endsAt = getDateTime(mission.endsAt);
  return startsAt <= baseEndsAt && endsAt >= baseStartsAt;
  // return ((endsAt >= baseStartsAt && endsAt <= baseEndsAt) || (startsAt >= baseStartsAt && startsAt <= baseEndsAt))
};

const computeStatusGaps = (statusHistory: NonNullable<Application['statusHistory']>) =>
  statusHistory.reduce<number[]>((soFar, {date}, index) => {
    if (!index) {
      return soFar;
    }
    soFar.push(Math.floor((getDateTime(date) - getDateTime(statusHistory[index - 1].date)) / 1000));
    return soFar;
  }, []);

export const sanitizeApplications = async (job: Job) => {
  const allActiveMissionsById = keyBy(
    await fetchMissions({
      filter: {isClosed: false},
      projection: {
        _id: 1,
        _sid: 1,
        startsAt: 1,
        endsAt: 1
      }
    }),
    '_id'
  );
  const allActiveEnrollments = await fetchEnrollments({
    filter: {isClosed: false}
  });
  // const allActiveEnrollmentsByMission = groupBy(allActiveEnrollments, 'mission');
  const allActiveEnrollmentsByWorker = groupBy(allActiveEnrollments, 'worker');
  const allActiveApplications = await fetchApplications({
    filter: {isClosed: false}
  });

  for (const application of allActiveApplications) {
    const {statusHistory} = application;
    const allStatuses = statusHistory!.map((statusObject) => statusObject.status);
    const uniqStatuses = uniq(allStatuses);

    // Regular queue / scheduled
    if (
      isEqual(allStatuses, ['applying']) ||
      isEqual(allStatuses, ['applying', 'queued']) ||
      isEqual(allStatuses, ['applying', 'scheduled'])
    ) {
      continue;
    }

    const lastStatus = allStatuses[allStatuses.length - 1];
    const allStatusesGaps = computeStatusGaps(statusHistory!);
    const minGap = Math.min(...allStatusesGaps);

    // Regular scheduled -> pending dance
    if (
      (isEqual(uniqStatuses, ['applying', 'scheduled', 'pending']) ||
        isEqual(uniqStatuses, ['applying', 'queued', 'scheduled']) ||
        isEqual(uniqStatuses, ['applying', 'queued', 'scheduled', 'pending'])) &&
      minGap > 60
    ) {
      continue;
    }

    // Bug confirmed !closed bug
    if (allStatuses.includes('confirmed') && lastStatus !== 'confirmed') {
      if (lastStatus === 'pending') {
        // d(application);
        const confirmedStatusIndex = allStatuses.indexOf('confirmed');
        const nextStatusHistory = statusHistory!.slice(0, confirmedStatusIndex + 1);
        const activeEnrollments = allActiveEnrollmentsByWorker[toString(application.worker)];
        const hasMatchingEnrollment = activeEnrollments.some(
          (enrollment) => enrollment.application === application._id
        );
        if (hasMatchingEnrollment) {
          dd('hasMatchingEnrollment');
        }
        const currentMission = allActiveMissionsById[toString(application.mission)];
        if (!currentMission) {
          // Mission is closed! terminate application
          // First revert statusHistory
          await updateApplication(application._sid!, {statusHistory: nextStatusHistory});
          await updateApplication(application._sid!, {clientStatus: 'terminated'});
          continue;
        }
        assert(currentMission, `Mission with id=${application.mission} not found!`);
        const hasConflictingEnrollment = activeEnrollments.some((enrollment) => {
          const mission = allActiveMissionsById[toString(enrollment.mission)];
          return hasMissionOverlap(currentMission, mission);
        });
        if (hasConflictingEnrollment) {
          // First revert statusHistory
          await updateApplication(application._sid!, {statusHistory: nextStatusHistory});
          await updateApplication(application._sid!, {workerStatus: 'withdrawn'});
          continue;
        } else {
          dd('noConflicintEnrollment');
        }
      }
    }

    // Bug queue->scheduled bugged dance
    if (minGap === 0 && ['scheduled', 'queued'].includes(lastStatus) && allStatuses.length > 5) {
      const lastStatusIndex = allStatuses.indexOf(lastStatus);
      const nextStatusHistory = statusHistory!.slice(0, lastStatusIndex + 1);
      // Reset to first scheduled
      await updateApplication(application._sid!, {statusHistory: nextStatusHistory});
      continue;
    }

    // Bug queue->scheduled bugged dance
    if (isEqual(allStatuses, ['applying', 'scheduled', 'queued'])) {
      const nextStatusHistory = [statusHistory![0], statusHistory![2]];
      // Reset to first scheduled
      await updateApplication(application._sid!, {statusHistory: nextStatusHistory});
      continue;
    }

    // d({minGap, uniqStatuses});
    // if (lastStatus === 'pending' &&
    //   if (['R57HN_HG3', '5FyjR63dc'].includes(application._sid)) {
    //     continue;
    //   }
    d({application});
    break;
  }
};

// Fix invalid queued applications
// const penalizedApplications = await fetchApplications({
//   filter: {isClosed: false, workerStatus: 'applying', clientStatus: 'pending'},
//   projection: {_id: 1, _sid: 1, clientStatus: 1, clientStatusDate: 1, statusHistory: 1, clientStatusDeadline: 1}
// });
// for (const application of penalizedApplications) {
//   const statusHistory = application.statusHistory!;
//   if (statusHistory!.length <= 2) {
//     continue;
//   }
//   const firstSchedule = statusHistory!.find(({status}) => status === 'scheduled');
//   const firstPending = statusHistory!.find(({status}) => status === 'pending');
//   if (!firstPending || !firstSchedule) {
//     continue;
//   }
//   const firstScheduleDate = new Date(firstSchedule.date);
//   const firstPendingDate = new Date(firstPending.date);
//   const diff = firstPendingDate.getTime() - firstScheduleDate.getTime();
//   if (diff < 2 * 864e5) {
//     const nextStatusHistory = statusHistory.slice(0, statusHistory.indexOf(firstSchedule) + 1);
//     await updateApplication(application._sid!, {clientStatus: 'scheduled', statusHistory: nextStatusHistory});
//     console.dir({diff, nextStatusHistory});
//   }
// }

// Fix overloaded applications
// const allScheduledMissions = await fetchMissions({
//   filter: {isClosed: false, status: 'scheduled'},
//   projection: {_sid: 1, headCount: 1}
// });
// const allScheduledMissionsById = keyBy(allScheduledMissions, '_id');
// const overloadApplicationSids = [];
// for (const scheduledMissionId of Object.keys(allScheduledMissionsById)) {
//   const mission = allScheduledMissionsById[scheduledMissionId];
//   const activeApplications = await fetchApplications({
//     filter: {
//       mission: mission._id,
//       isClosed: false,
//       workerStatus: {$in: ['applying', 'confirmed']},
//       clientStatus: 'scheduled'
//     },
//     projection: {_id: 1, _sid: 1, clientStatus: 1, clientStatusDate: 1, statusHistory: 1},
//     sort: {clientStatusDate: -1}
//   });
//   const {headCount} = mission;
//   if (activeApplications.length > headCount) {
//     const overloadCount = activeApplications.length - headCount;
//     const overloadApplications = activeApplications.slice(0, overloadCount);
//     for (const application of overloadApplications) {
//       const statusHistory = application.statusHistory!;
//       const nextStatusHistory = statusHistory.slice(0, statusHistory.length - 1);
//       const lastStatus = nextStatusHistory[nextStatusHistory.length - 1];
//       if (lastStatus.role !== 'client') {
//         log.warn(
//           `About to queue overloaded application=${chalkString(application._sid)} for mission=${chalkString(
//             mission._sid
//           )} ...`
//         );
//         overloadApplicationSids.push(application._sid);
//         await updateApplication(application._sid!, {clientStatus: 'queued'});
//         continue;
//       }
//       // assert(
//       //   lastStatus.role == 'client',
//       //   `Unexpected last status=${lastStatus.status} for application=${application._sid}`
//       // );
//       log.warn(
//         `About to revert overloaded application=${chalkString(application._sid)} for mission=${chalkString(
//           mission._sid
//         )} ...`
//       );
//       overloadApplicationSids.push(application._sid);
//       await updateApplication(application._sid!, {clientStatus: lastStatus.status as ApplicationClientStatus});
//     }
//   }
// }
