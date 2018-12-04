import {models as userModels} from '@joonca/core-users';
import {models as missionModels} from '@joonca/core-missions';

export default {
  ...userModels,
  ...missionModels
};
