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

import user from './models/user';
import worker from './models/worker';

import users from './routers/users';

const models = {user, worker};
const routers = {users};

export {models, routers};
