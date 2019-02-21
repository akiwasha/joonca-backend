import fs from 'fs';
import assert from 'assert';
import {promisify} from 'util';
import {FIXTURES_PATH} from 'src/config/env';

const readFile = promisify(fs.readFile);
// const writeFile = promisify(fs.writeFile);

// export const fetchApiAccount = async () => {
//   const {body} = await client.get('/apiaccount');
//   // await writeFile(`${__dirname}/out.json`, JSON.stringify({body}, null, 2));
//   return body;
// };

export const getApplication = async (sid: string, query = {}) => {
  assert(sid);
  const buffer = await readFile(`${FIXTURES_PATH}/joonca/application.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return {...payload, _sid: sid};
};
