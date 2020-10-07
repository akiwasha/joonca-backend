import {models as authModels} from '@joonca/core-auth';
import {models as userModels} from '@joonca/core-users';
import {models as missionModels} from '@joonca/core-missions';
import {models as fileModels} from '@joonca/core-files';

export const models = {
  ...authModels,
  ...userModels,
  ...missionModels,
  ...fileModels
};
