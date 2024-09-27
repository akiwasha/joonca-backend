import {Application, Mission} from '@joonca/typings';
import {ObjectId} from '@mongozest/core';
import {createApplication} from 'src/api/joonca';

export const createJooncaApplication = async (
  mission: Partial<Mission>,
  workerId: ObjectId,
  userId: ObjectId
): Promise<Partial<Application>> => {
  const CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY = prepareApplicationData(mission as Mission, workerId, userId);
  const {missionId} = await createApplication(CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY);
  return {missionId, ...CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY};
};

const COMMON_CARREFOUR_APPLICATION_DATA: Partial<Application> = {
  workerStatus: 'confirmed',
  clientStatus: 'scheduled',
  status: 'confirmed'
};

export const prepareApplicationData = (mission: Mission, workerId: ObjectId, userId: ObjectId): Application => {
  const {_id, position, organization} = mission;
  return {
    ...COMMON_CARREFOUR_APPLICATION_DATA,
    mission: _id!,
    position: position,
    organization: organization,
    worker: workerId,
    user: userId
  };
};
