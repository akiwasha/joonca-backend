import {DataSource, DataSourceConfig} from 'apollo-datasource';
import {MongoClient} from 'mongodb';

import {MONGODB_URI} from 'config/env';

import {Db, MongoClientOptions} from 'mongodb';

const resolveMongoDatabase = async (dbName: string): Promise<Db> => {
  const clientOptions: MongoClientOptions = {
    useNewUrlParser: true
  };
  const client = await MongoClient.connect(
    MONGODB_URI,
    clientOptions
  );
  return client.db(dbName);
  client.close();
};

// abstract
export default class MongoDataSource<TContext = any> extends DataSource {
  context!: TContext;
  // memoizedResults = new Map<string, Promise<any>>();

  async initialize(config: DataSourceConfig<TContext>): void {
    this.context = config.context;
    // this.httpCache = new HTTPCache(config.cache);
    d({context: this.context});
    return await new Promise((resolve, reject) => {
      setTimeout(() => {
        d('resolve');
        resolve({foo: 'bar'});
      }, 5000);
    });
  }

  collection(collectionName: string) {
    d('collection', collectionName);
  }
}
