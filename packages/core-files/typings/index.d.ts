// import {ObjectId} from 'mongodb';

import MulterFile = Express.Multer.File;

type UploadLevel = 'public' | 'protected' | 'private';

interface UploadOptions {
  key: string;
  level?: UploadLevel;
  owner: ObjectId;
  replace: bool
}
