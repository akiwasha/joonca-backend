import {routers as authRouters} from '@joonca/core-auth';
import {routers as usersRouters} from '@joonca/core-users';
import {routers as missionsRouters} from '@joonca/core-missions';

export default {
  ...usersRouters,
  ...missionsRouters,
  users: authRouters.users,
  devices: authRouters.devices
};
