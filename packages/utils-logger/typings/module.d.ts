/// <reference types="bunyan" />

declare namespace NodeJS {
  export interface Global {
    d: any;
    dd: any;
  }
}

declare const Logger: Logger;

export default Logger;
