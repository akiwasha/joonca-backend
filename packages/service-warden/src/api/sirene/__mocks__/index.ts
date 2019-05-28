import fs from 'fs';
import {promisify} from 'util';

const FIXTURES_PATH = `${__dirname}/../../../../test/fixtures`;
const readFile = promisify(fs.readFile);

export const getSirenDetails = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/getSirenDetails.json`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return payload;
};
