import {readFile} from 'fs';
import {castIvalisOrderAsMission} from './../../src/utils/casting';
import {promisify} from 'util';

jest.mock('@joonca/utils-maps');

const readFileAsync = promisify(readFile);
const loadJsonFixture = async (name: string) => {
  const buffer = await readFileAsync(`${__dirname}/../fixtures/${name}.json`);
  return JSON.parse(buffer.toString('utf8'));
};

describe('utils', () => {
  describe('castIvalisOrderAsMission', () => {
    it('should properly cast an order n°190117', async () => {
      const {body} = await loadJsonFixture('ivalis/order_190117');
      const mission = await castIvalisOrderAsMission(body.order);
      expect(mission).toMatchSnapshot();
    });
    it('should properly cast an order n°190625', async () => {
      const order = await loadJsonFixture('ivalis/order_190625');
      const mission = await castIvalisOrderAsMission(order);
      expect(mission).toMatchSnapshot();
    });
    it('should properly cast an order n°190902', async () => {
      const order = await loadJsonFixture('ivalis/order_190902');
      const mission = await castIvalisOrderAsMission(order);
      expect(mission).toMatchSnapshot();
    });
  });
});
