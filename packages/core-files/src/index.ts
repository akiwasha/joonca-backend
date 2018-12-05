export {default as models} from './models';

import files from './routers/files';

import schemaFilePlugin from './models/plugins/schemaFilePlugin';
export {schemaFilePlugin};

const routers = {files};

export {routers};
