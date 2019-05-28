import fs from 'fs';
import assert from 'assert';
import {promisify} from 'util';
// import {FIXTURES_PATH} from 'src/config/env';

const FIXTURES_PATH = `${__dirname}/../../../../test/fixtures`;
const readFile = promisify(fs.readFile);
// const writeFile = promisify(fs.writeFile);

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
export const updateWorker = async () => {
  return {ok: 1, n: 1};
};
