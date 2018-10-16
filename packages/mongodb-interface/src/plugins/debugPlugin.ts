import {inspect as defaultInspect} from 'util';

const inspect = (maybeObject: object) =>
  defaultInspect(maybeObject, {compact: true, colors: true, depth: Infinity, breakLength: Infinity});

const log = (maybeString: string) => console.log(`> mongodb: ${maybeString}`);

export default function debugPlugin(model, options) {
  const {collectionName} = model;

  // @TODO
  // model.pre('insertOne', (insert: TSchema) => {
  model.pre('insertOne', (doc: TSchema) => {
    log(`db.${collectionName}.insertOne(${inspect(doc)})`);
  });
  model.pre('insertMany', (docs: TSchema[]) => {
    log(`db.${collectionName}.insertMany(${inspect(docs)})`);
  });
  // model.preUpdate(({filter, update}: {filter: FilterQuery<TSchema>; update: UpdateQuery<TSchema> | TSchema}) => {
  //   log(`db.${collectionName}.updateOne(${inspect(filter)}, ${inspect(update)})`);
  // });
  model.pre('findOne', (query: FilterQuery<TSchema>) => {
    log(`db.${collectionName}.findOne(${inspect(query)})`);
  });
  model.pre('findMany', (query: FilterQuery<TSchema>) => {
    log(`db.${collectionName}.find(${inspect(query)})`);
  });
}
