/// <reference types="bunyan" />

interface LogObject {
  name: string;
  streams?: Stream[];
  level?: LogLevel;
  stream?: NodeJS.WritableStream;
  serializers?: Serializers;
  src?: boolean;
  [custom: string]: any;
}
