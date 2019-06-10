import {uniqueId} from 'lodash';

export default {
  add: async (name: string) => ({name, id: uniqueId()}),
  close: async () => {}
};
