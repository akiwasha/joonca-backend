import {
  Application,
  ApplicationClientStatus,
  ApplicationStatus,
  ApplicationWorkerStatus,
  Mission,
  MissionStatus
} from '@joonca/typings';
import {ObjectId} from '@mongozest/core';
import {createApplication} from 'src/api/joonca';

export const createJooncaApplication = async (
  mission: Partial<Mission>,
  workerId: ObjectId,
  userId: ObjectId
): Promise<Partial<Application>> => {
  const CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY = prepareApplicationData(mission as Mission, workerId, userId);
  const jooncaApplication = await createApplication(CREATE_CARREFOUR_MISSION_ENROLLMENT_BODY);
  return jooncaApplication;
};

const COMMON_CARREFOUR_APPLICATION_DATA: Partial<Application> = {
  // workerStatus: 'confirmed',
  // clientStatus: 'scheduled',
  // status: 'confirmed'
};

export const prepareApplicationData = (mission: Mission, workerId: ObjectId, userId: ObjectId): Application => {
  const {_id, position, organization, status, _sid} = mission;
  if (!status) {
    throw new Error(`No status set for mission ${_sid} !`);
  }
  const applicationStatuses = setApplicationStatuses(status);
  return {
    ...COMMON_CARREFOUR_APPLICATION_DATA,
    mission: _id!,
    position: position,
    organization: organization,
    worker: workerId,
    user: userId,
    ...applicationStatuses
  };
};

const setApplicationStatuses = (missionStatus: MissionStatus) => {
  let applicationStatus: ApplicationStatus;
  let applicationWorkerStatus: ApplicationWorkerStatus;
  let applicationClientStatus: ApplicationClientStatus;
  switch (missionStatus) {
    case 'cancelled':
      applicationStatus = 'cancelled';
      applicationWorkerStatus = 'confirmed';
      applicationClientStatus = 'cancelled';
      break;
    case 'draft':
    case 'published':
      applicationStatus = 'accepted';
      applicationWorkerStatus = 'confirmed';
      applicationClientStatus = 'accepted';
      break;
    case 'scheduled':
    case 'ended':
      applicationStatus = 'confirmed';
      applicationWorkerStatus = 'confirmed';
      applicationClientStatus = 'scheduled';
      break;
    default:
      applicationStatus = 'accepted';
      applicationWorkerStatus = 'confirmed';
      applicationClientStatus = 'accepted';
      break;
  }
  return {status: applicationStatus, workerStatus: applicationWorkerStatus, clientStatus: applicationClientStatus};
};
