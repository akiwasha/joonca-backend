import {Application, Mission} from '@joonca/typings';
import {createApplication} from 'src/api/joonca';

export const createJooncaApplication = async (mission: Mission): Promise<Partial<Application>> => {
  const CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY = prepareApplicationData(mission);
  const {missionId} = await createApplication(CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY);
  return {missionId, ...CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY};
};

export const prepareApplicationData = (mission: Mission): Application => {};
