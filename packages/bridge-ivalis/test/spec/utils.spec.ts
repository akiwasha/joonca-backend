import {readFile} from 'fs';
import {castIvalisOrderAsMission} from './../../src/utils/casting';
import {promisify} from 'util';

// jest.mock('@joonca/utils-maps');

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
    it('should properly cast an order n°a0K1p00000apxCpEAI', async () => {
      const order = await loadJsonFixture('ivalis/order_a0K1p00000apxCpEAI');
      const mission = await castIvalisOrderAsMission(order);
      expect(mission).toMatchSnapshot();
    });
    it('should properly cast an order n°a0K0800000fHa4lEAC', async () => {
      const order = await loadJsonFixture('ivalis/order_a0K0800000fHa4lEAC');
      const mission = await castIvalisOrderAsMission(order);
      expect(mission).toMatchSnapshot();
    });
    it.only('should properly cast an order n°a0K0800000fHaaCEAS', async () => {
      const order = await loadJsonFixture('ivalis/order_a0K0800000fHaaCEAS');
      const mission = await castIvalisOrderAsMission(order);
      expect(mission).toMatchSnapshot();
    });
  });
});
