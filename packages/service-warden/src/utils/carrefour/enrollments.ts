import {Application, ApplicationStatus, Enrollment, EnrollmentStatus, ObjectId} from '@joonca/typings';
import {createEnrollment} from 'src/api/joonca';

export const createJooncaEnrollment = async (
  application: Partial<Application>,
  workerId: ObjectId,
  userId: ObjectId
): Promise<Partial<Enrollment>> => {
  const CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY = prepareEnrollmentData(application as Application, workerId, userId);
  const enrollment = await createEnrollment(CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY);
  return enrollment;
};

export const prepareEnrollmentData = (application: Application, workerId: ObjectId, userId: ObjectId): Enrollment => {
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
  return {
    application: applicationId!,
    mission: missionId,
    position: positionId,
    organization: organizationId,
    worker: workerId,
    user: userId,
    status: setEnrollmentStatus(applicationStatus)
  };
};

const setEnrollmentStatus = (applicationStatus: ApplicationStatus) => {
  let enrollmentStatus: EnrollmentStatus;
  switch (applicationStatus) {
    case 'cancelled':
      enrollmentStatus = 'cancelled';
      break;
    case 'accepted':
    case 'confirmed':
      enrollmentStatus = 'confirmed';
    default:
      enrollmentStatus = 'confirmed';
  }
  return enrollmentStatus;
};
