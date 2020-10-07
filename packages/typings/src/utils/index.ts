import type {ObjectId, DeleteWriteOpResultObject} from 'mongodb';
import type {DefaultSchema, ForeignRef} from '@mongozest/core';
export * from './Document';
export * from './Place';

export {DefaultSchema, ForeignRef};

// export type Document = {
//   _id: ObjectId;
// };

export type Writeable<T> = {-readonly [P in keyof T]: T[P]};
export type Optional<T, K extends keyof T> = {
  [P in K]?: T[P];
} &
  {
    [P in Exclude<keyof T, K>]: T[P];
  };

// export type ForeignRef<T extends Document> = ObjectId | T;
export type ISODate = string;
export type DateLike = Date | ISODate;
export type ShortId = string;
export type FileRef = string;
export type {ObjectId};

export type CascadeDeleteOperation<T = DeleteWriteOpResultObject['result']> = Record<string, T>;

// type Pick<T, K extends keyof T> = {
//   [P in K]: T[P];
// };
// type Partial<T> = {
//   [P in keyof T]?: T[P];
// };
// type Exclude<T, U> = T extends U ? never : T;
