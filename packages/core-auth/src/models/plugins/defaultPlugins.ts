import {schemaFilePlugin} from '@joonca/core-files';
import {
  collectionDefaultsPlugin,
  createdByPlugin,
  lastModifiedPlugin,
  populationPlugin,
  schemaCastingPlugin,
  schemaDefaultsPlugin,
  schemaIndexesPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  shortIdPlugin,
  trimPlugin
} from '@mongozest/plugins';

export const defaultPlugins = [
  createdByPlugin,
  lastModifiedPlugin,
  shortIdPlugin,
  schemaDefaultsPlugin,
  schemaProjectionPlugin,
  schemaValidationPlugin,
  schemaIndexesPlugin,
  collectionDefaultsPlugin,
  schemaFilePlugin,
  populationPlugin,
  schemaCastingPlugin,
  trimPlugin
];
