import fs from 'fs';
import {promisify} from 'util';
import {FIXTURES_PATH} from 'src/config/env';

const readFile = promisify(fs.readFile);

const FIXTURES = {
  getSirenDetails: 'getSirenDetails_olouvignes.json'
};

export const getSirenDetails = async () => {
  const buffer = await readFile(`${FIXTURES_PATH}/${FIXTURES.getSirenDetails}`);
  const payload = JSON.parse(buffer.toString('utf8'));
  return payload;
};
