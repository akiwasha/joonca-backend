import fs from 'fs';
import assert from 'assert';
import {promisify} from 'util';
import {FIXTURES_PATH} from 'src/config/env';

const readFile = promisify(fs.readFile);
// const writeFile = promisify(fs.writeFile);

const overrides = {
  application: {},
  mission: {}
};

export const getMission = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/mission.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return {...payload, ...overrides.mission};
};

export const findMission = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/mission.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return [{...payload, ...overrides.mission}];
};

export const __overrideMockedMission = payload => {
  Object.assign(overrides.mission, payload);
};

export const createMission = async mission => {
  return {...mission, _id: '5c4b0a45c6f65037743f94f9', _sid: '5gl0ZzoFf'};
};
export const updateMission = async mission => {
  return {...mission};
};

export const cancelMission = async () => {
  return {ok: 1, n: 1};
};

export const fetchMissionApplications = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/missionApplications.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return payload;
  // return {...payload, ...overrides.mission};
};
