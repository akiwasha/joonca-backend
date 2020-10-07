import {models as authModels} from '@joonca/core-auth';
import {models as fileModels} from '@joonca/core-files';
import {models as missionModels} from '@joonca/core-missions';
import {models as userModels} from '@joonca/core-users';

export const models = {...authModels, ...fileModels, ...missionModels, ...userModels};
