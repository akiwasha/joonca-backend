import type {Document} from '@joonca/typings';
import {Model, Schema} from '@mongozest/core';
import {defaultPlugins} from './plugins';

export type Quality = Document & {
  name: string;
};

export default class QualityModel extends Model<Quality> {
  static modelName = 'Quality';
  static schema: Schema<Quality> = {
    name: {bsonType: 'string', trim: true, required: true, index: {unique: true}}
  };
  static plugins = [...defaultPlugins];
}
