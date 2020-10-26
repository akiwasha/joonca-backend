export {};

declare global {
  namespace NodeJS {
    interface Global {
      __PACKAGE_NAME__: string;
      __PACKAGE_VERSION__: string;
      __GIT_COMMIT_HASH__: string;
      __GIT_COMMIT_DATE__: string;
      __BUILD_DATE__: string;
    }
  }
}
