import {models as userModels} from '@joonca/core-users';
import {models as fileModels} from '@joonca/core-files';

export default {
  ...userModels,
  ...fileModels
};
