import fs from 'fs';
import assert from 'assert';
import got from 'got';
import {promisify} from 'util';
import {FIXTURES_PATH} from 'src/config/env';
import client from './../client';

const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);

// export const fetchApiAccount = async () => {
//   const {body} = await client.get('/apiaccount');
//   // await writeFile(`${__dirname}/out.json`, JSON.stringify({body}, null, 2));
//   return body;
// };

export const createMission = async mission => {
  assert(mission);
  return {...mission, _id: '5c4b0a45c6f65037743f94f9', _sid: '5gl0ZzoFf'};
};
