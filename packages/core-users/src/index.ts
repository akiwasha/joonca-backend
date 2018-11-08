// import 'source-map-support/register';

// import bootstrap from './bootstrap';
// import users from './routers/users';
// import apiKeys from './routers/apiKeys';
// import teams from './routers/teams';
// import roles from './routers/roles';

// import * as schemas from './models';

// import {ACTIVITY_CODES as USER_ACTIVITY_CODES} from './models/plugins/user-activity';

// const routers = {users, teams, roles, apiKeys};

// export {bootstrap, routers, schemas, USER_ACTIVITY_CODES};

import User from './models/user';
import Group from './models/group';
import Worker from './models/worker';

import users from './routers/users';
import workers from './routers/workers';

const models = {User, Group, Worker};
const routers = {users, workers};

export {models, routers};
