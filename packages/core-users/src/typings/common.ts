import type {ObjectId} from 'mongodb';

export type Document = {
  _id: ObjectId;
  _sid: ShortId;
};

export type ISODate = string;
export type DateLike = Date | ISODate;
export type ShortId = string;
