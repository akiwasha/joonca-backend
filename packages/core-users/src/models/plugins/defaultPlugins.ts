import {
  lastModifiedPlugin,
  schemaDefaultsPlugin,
  schemaIndexesPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  collectionDefaultsPlugin,
  shortIdPlugin
} from '@mgcrea/mongozest';

import {schemaFilePlugin} from '@joonca/core-files';

export default [
  lastModifiedPlugin,
  shortIdPlugin,
  schemaDefaultsPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  schemaIndexesPlugin,
  collectionDefaultsPlugin,
  schemaFilePlugin
];
