
export {};

declare global {
  namespace NodeJS {
    interface Global {
      __APP_NAME__: string;
      __APP_VERSION__: string;
      __APP_COMMIT__: string;
    }
  }
}
