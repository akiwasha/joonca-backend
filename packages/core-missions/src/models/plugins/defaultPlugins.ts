import {
  collectionDefaultsPlugin,
  createdByPlugin,
  lastModifiedPlugin,
  populatePlugin,
  schemaCastingPlugin,
  schemaDefaultsPlugin,
  schemaIndexesPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  shortIdPlugin
} from '@mgcrea/mongozest';

import {schemaFilePlugin} from '@joonca/core-files';

export default [
  lastModifiedPlugin,
  createdByPlugin,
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
