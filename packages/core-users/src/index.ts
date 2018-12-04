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

export {default as models} from './models';
import * as schemas from './models/schemas';

import users from './routers/users';
import organizations from './routers/organizations';
import workers from './routers/workers';

const routers = {organizations, users, workers};

export {routers, schemas};
