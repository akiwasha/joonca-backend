// import {ObjectId} from 'mongodb';

export {Application} from express;
// import ExpressApplication = Express.Application;

type UploadLevel = 'public' | 'protected' | 'private';

interface UploadOptions {
  key: string;
  level?: UploadLevel;
  owner: ObjectId;
}
