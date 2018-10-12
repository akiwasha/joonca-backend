import {DataSource, DataSourceConfig} from 'apollo-datasource';

// abstract
export default class MongoDataSource<TContext = any> extends DataSource {
  context!: TContext;
  // memoizedResults = new Map<string, Promise<any>>();

  initialize(config: DataSourceConfig<TContext>): void {
    this.context = config.context;
    // this.httpCache = new HTTPCache(config.cache);
    d({context: this.context});
  }

  collection() {

  }
}
