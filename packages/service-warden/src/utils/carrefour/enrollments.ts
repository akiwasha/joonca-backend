import {Application, ApplicationStatus, Enrollment, EnrollmentStatus, Mission, ObjectId} from '@joonca/typings';
import {createEnrollment} from 'src/api/joonca';
import {checkIfMissionIsFinished} from './missions';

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
  const enrollment = await createEnrollment(CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY);
  return enrollment;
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
