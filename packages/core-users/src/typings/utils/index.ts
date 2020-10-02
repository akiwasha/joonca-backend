import type {ObjectId} from 'mongodb';

export type Document = {
  _id: ObjectId;
  _sid: ShortId;
};

export type ForeignRef<T extends Document> = ObjectId | T;
export type ISODate = string;
export type DateLike = Date | ISODate;
export type ShortId = string;
export type File = string;
export type {ObjectId};
