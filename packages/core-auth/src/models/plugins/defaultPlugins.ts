import {
  createdByPlugin,
  populatePlugin,
  lastModifiedPlugin,
  schemaDefaultsPlugin,
  schemaIndexesPlugin,
  schemaCastingPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  collectionDefaultsPlugin,
  shortIdPlugin
} from '@mgcrea/mongozest';

import {schemaFilePlugin} from '@joonca/core-files';

export default [
  createdByPlugin,
  lastModifiedPlugin,
  shortIdPlugin,
  schemaDefaultsPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  schemaIndexesPlugin,
  collectionDefaultsPlugin,
  schemaFilePlugin,
  populatePlugin,
  [schemaCastingPlugin, {castDecimalsAsFloats: true}]
];
