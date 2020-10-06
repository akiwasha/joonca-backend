import 'mongodb';

declare module 'mongodb' {
  export interface FindOneOptions {
    population: Record<string, unknown>;
  }
}
