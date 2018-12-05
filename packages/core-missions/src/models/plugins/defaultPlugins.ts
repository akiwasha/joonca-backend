import {
  lastModifiedPlugin,
  schemaDefaultsPlugin,
  schemaIndexesPlugin,
  schemaProjectionPlugin,
  collectionDefaultsPlugin,
  shortIdPlugin
} from '@mgcrea/mongozest';

import {schemaFilePlugin} from '@joonca/core-files';

export default [
  lastModifiedPlugin,
  shortIdPlugin,
  schemaDefaultsPlugin,
  schemaProjectionPlugin,
  schemaIndexesPlugin,
  collectionDefaultsPlugin,
  schemaFilePlugin
];
