import type {DefaultSchema} from '@mongozest/core';
import type {CreatedByPluginSchema, LastModifiedPluginSchema} from '@mongozest/plugins';

export type DefaultPluginsSchema = CreatedByPluginSchema & LastModifiedPluginSchema;
export type Document = DefaultSchema & DefaultPluginsSchema;
