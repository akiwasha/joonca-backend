export {};

declare global {
  namespace NodeJS {
    interface Global {
      __PACKAGE_NAME__: string;
      __PACKAGE_VERSION__: string;
      __PACKAGE_COMMIT__: string;
    }
  }
}
