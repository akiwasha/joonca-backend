export {default as models} from './models';

import files from './routers/files';

export {schemaFilePlugin} from './models/plugins/schemaFilePlugin';

const routers = {files};

export {routers};
