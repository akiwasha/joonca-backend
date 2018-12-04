/// <reference types="@mgcrea/mongozest" />

// import {MongoDBLeaf} from '@mgcrea/mongozest';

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
