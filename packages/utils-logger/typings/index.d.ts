/// <reference types="bunyan" />

declare namespace NodeJS {
  interface Global {
    d: any;
    dd: any;
  }
}

interface LogObject {
  name: string;
  streams?: Stream[];
  level?: LogLevel;
  stream?: NodeJS.WritableStream;
  serializers?: Serializers;
  src?: boolean;
  [custom: string]: any;
}
