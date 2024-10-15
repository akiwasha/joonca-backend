import {Application, ApplicationStatus, Enrollment, Mission, MissionStatus, ObjectId} from '@joonca/typings';
import {createEnrollment, fetchEnrollments, updateEnrollment} from 'src/api/joonca';
import {checkIfMissionIsFinished} from './missions';
import assert from 'assert';

export const createJooncaEnrollment = async (
  application: Partial<Application>,
  mission: Partial<Mission>,
  workerId: ObjectId,
  userId: ObjectId
): Promise<Partial<Enrollment>> => {
  const CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY = prepareEnrollmentData(
    application as Application,
    mission as Mission,
    workerId,
    userId
  );
  return await createEnrollment(CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY);
};

export const updateJooncaEnrollment = async (application: Application, mission: Mission) => {
  assert(application, 'application is undefined!');
  assert(application.status, 'application.status is undefined!');
  const currentJooncaEnrollments = await fetchEnrollments({filter: {mission: application._id}, sort: {updatedAt: -1}});
  const enrollment = currentJooncaEnrollments[0];
  assert(enrollment._sid, 'enrollment._sid is undefined!');
  const isMissionFinished = checkIfMissionIsFinished(mission);
  const jooncaEnrollmentStatusUpdate = setEnrollmentStatus(application.status, isMissionFinished);
  return await updateEnrollment(enrollment._sid, {$set: jooncaEnrollmentStatusUpdate});
};

export const shouldCreateEnrollment = (mission: Mission) => {
  assert(mission.status, 'mission.status is undefined!');
  return ['scheduled', 'ended'].includes(mission.status);
};

const prepareEnrollmentData = (
  application: Application,
  mission: Mission,
  workerId: ObjectId,
  userId: ObjectId
): Enrollment => {
  const {
    mission: missionId,
    position: positionId,
    organization: organizationId,
    _id: applicationId,
    _sid: applicationSid,
    status: applicationStatus
  } = application;
  if (!applicationStatus) {
    throw new Error(`No status set for application ${applicationSid} !`);
  }
  const isMissionFinished = checkIfMissionIsFinished(mission);

  return {
    application: applicationId!,
    mission: missionId,
    position: positionId,
    organization: organizationId,
    worker: workerId,
    user: userId,
    status: setEnrollmentStatus(applicationStatus, isMissionFinished)
  };
};

const setEnrollmentStatus = (applicationStatus: ApplicationStatus, isMissionFinished: boolean) => {
  if (isMissionFinished) {
    return 'performed';
  } else if (applicationStatus === 'cancelled') {
    return 'cancelled';
  } else {
    return 'confirmed';
  }
};
