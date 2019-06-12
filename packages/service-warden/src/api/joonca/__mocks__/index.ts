import fs from 'fs';
import {promisify} from 'util';
import {FIXTURES_PATH} from 'src/config/env';

const readFile = promisify(fs.readFile);
// const writeFile = promisify(fs.writeFile);

const FIXTURES = {
  getWorker: 'getWorker_olouvignes.json',
  getTimesheet: 'getTimesheet.json'
};

// export const fetchApiAccount = async () => {
//   const {body} = await client.get('/apiaccount');
//   // await writeFile(`${__dirname}/out.json`, JSON.stringify({body}, null, 2));
//   return body;
// };

export const fetchMissions = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/missions.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return payload;
};

export const fetchPastMissions = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/missions.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return payload;
};

export const terminateMission = async () => {
  return {ok: 1, n: 1};
};

export const getWorker = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/${FIXTURES.getWorker}`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return payload;
};
export const updateWorker = async () => {
  return {ok: 1, n: 1};
};

export const getTimesheet = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/${FIXTURES.getTimesheet}`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return payload;
};
