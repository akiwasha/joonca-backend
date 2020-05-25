import fs from 'fs';
import assert from 'assert';
import {promisify} from 'util';
import {FIXTURES_PATH} from 'src/config/env';

const readFile = promisify(fs.readFile);
// const writeFile = promisify(fs.writeFile);

// export const fetchApiAccount = async () => {
//   const {body} = await client.get('apiaccount');
//   // await writeFile(`${__dirname}/out.json`, JSON.stringify({body}, null, 2));
//   return body;
// };

const overrides = {
  application: {},
  mission: {}
};

export const getMission = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/mission.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return {...payload, ...overrides.mission};
};

export const __overrideMockedMission = (payload) => {
  Object.assign(overrides.mission, payload);
};

export const getApplication = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/application.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return {...payload, ...overrides.application};
};

export const __overrideMockedApplication = (payload) => {
  Object.assign(overrides.application, payload);
};

export const getUserDevices = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/userDevices.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return payload;
};
