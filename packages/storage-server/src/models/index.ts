import {models as authModels} from '@joonca/core-auth';
import {models as fileModels} from '@joonca/core-files';

export default {
  ...authModels,
  ...fileModels
};
