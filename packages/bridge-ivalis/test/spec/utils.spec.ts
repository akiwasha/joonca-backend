import {readFile} from 'fs';
import {castIvalisOrderAsMission} from './../../src/utils/casting';
import {promisify} from 'util';

const readFileAsync = promisify(readFile);
const loadJsonFixture = async (name: string) => {
  const buffer = await readFileAsync(`${__dirname}/../fixtures/${name}.json`);
  return JSON.parse(buffer.toString('utf8'));
};

describe('utils', () => {
  describe('castIvalisOrderAsMission', () => {
    it('should properly cast an order', async () => {
      const {body} = await loadJsonFixture('ivalis/order');
      const mission = await castIvalisOrderAsMission(body.order);
      expect(mission).toMatchSnapshot();
    });
  });
});
