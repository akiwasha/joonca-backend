import {Enrollment, Mission} from '@joonca/typings';
import {createEnrollment} from 'src/api/joonca';

export const createJooncaEnrollment = async (mission: Mission): Promise<Partial<Enrollment>> => {
  const CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY = prepareEnrollmentData(mission);
  const enrollment = await createEnrollment(CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY);
  return enrollment;
};

export const prepareEnrollmentData = (mission: Mission): Enrollment => {};
