import '@mongozest/core';

import {BaseSchema} from '@mongozest/core/lib/schema';
import {ObjectId} from 'mongodb';

declare module '@mongozest/core' {
  export class Model {
    otherModel<TSchema extends BaseSchema = BaseSchema>(modelName: string): Model<TSchema>
    lazyIdFromSid(sid: string): Promise<ObjectId>
  }
}
