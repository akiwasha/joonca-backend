/// <reference types="@mgcrea/mongodb-leaf" />

// import {MongoDBLeaf} from '@mgcrea/mongodb-leaf';

import Model = MongoDBLeaf.Model;

type UploadLevel = 'public' | 'protected' | 'private';

interface LogObject {
  name: string;
  streams?: Stream[];
  level?: LogLevel;
  stream?: NodeJS.WritableStream;
  serializers?: Serializers;
  src?: boolean;
  [custom: string]: any;
}
