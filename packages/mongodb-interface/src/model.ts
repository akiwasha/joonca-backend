// @docs https://www.mongodb.com/blog/post/handling-files-using-mongodb-stitch-and-aws-s3
// https://github.com/hapijs/joi/blob/v13.7.0/API.md

import autoCastingPlugin from './plugins/autoCastingPlugin';
import {cloneDeep, snakeCase} from 'lodash';
import pluralize from 'pluralize';

import {
  Db as MongoDb,
  Collection,
  CollectionInsertOneOptions,
  InsertOneWriteOpResult,
  FilterQuery,
  FindOneOptions
} from 'mongodb';
interface TSchema {}

export default class Model {
  static collectionName = null;
  static jsonSchema = null; // @deprecated
  static defaults = [];
  static plugins = [];

  collectionName: string;
  defaults: Array<T>;
  jsonSchema: Object; // @deprecated
  schema: Object;
  collection: Collection;
  db: MongoDb;

  constructor(db: MongoDb) {
    const {name: modelName, collectionName, defaults, schema} = this.constructor;
    this.collectionName = collectionName ? collectionName : pluralize(modelName);
    this.defaults = cloneDeep(defaults);
    this.schema = cloneDeep(schema);
    this.buildJsonSchema(); // drop me once
    this.db = db;
  }

  // Initialization

  async initialize() {
    const {collectionName, db, defaults} = this;
    // Load plugins
    await this.loadPlugins();
    // Build schema
    this.buildJsonSchema();
    // Setup collection
    const doesExist = await this.hasCollection();
    await (doesExist ? this.updateCollection() : this.createCollection());
    this.collection = db.collection(collectionName);
    // Load defaults
    if (defaults.length) {
      // Only if the collection is empty!
      const count = await this.collection.estimatedDocumentCount({maxTimeMS: 50});
      if (!count) {
        await this.insertMany(defaults);
        // const {insertedIds} = response;
        // this.defaults = await this.find({_id: {$in: insertedIds}});
      }
    }
  }

  private buildJsonSchema() {
    // @TODO
    this.jsonSchema = this.constructor.jsonSchema;
  }
  private async hasCollection() {
    const {collectionName, db} = this;
    const collections = await db.listCollections({name: collectionName}, {nameOnly: true}).toArray();
    return collections.length > 0;
  }
  private async createCollection() {
    const {collectionName, jsonSchema, db} = this;
    return await db.createCollection(collectionName, {
      validator: {
        $jsonSchema: jsonSchema
      }
    });
  }
  private async updateCollection() {
    const {collectionName, jsonSchema, db} = this;
    return await db.command({
      collMod: collectionName,
      validator: {
        $jsonSchema: jsonSchema
      }
    });
  }
  private async loadPlugins() {
    const {collectionName, db} = this;
    const {plugins} = this.constructor;
    const internalPlugins = [autoCastingPlugin];
    internalPlugins.concat(plugins).forEach(pluginConfig => {
      if (Array.isArray(pluginConfig)) {
        pluginConfig[0](this, pluginConfig[1]);
      } else {
        pluginConfig(this);
      }
    });
  }

  statics = {};

  hooks = {
    pre: {
      // initialize: [],
      insert: [],
      update: [],
      find: []
    },
    post: {
      // initialize: [],
      insert: [],
      update: [],
      find: []
    }
  };

  addStatics(staticsMap) {
    Object.assign(this.statics, staticsMap);
  }

  addSchemaProperties(additionalProperties) {
    const {jsonSchema} = this;
    Object.assign(jsonSchema.properties, additionalProperties);
  }
  preInsert(callback) {
    this.hooks.pre.insert.push(callback);
  }
  postInsert(callback) {
    this.hooks.post.insert.push(callback);
  }
  preUpdate(callback) {
    this.hooks.pre.update.push(callback);
  }
  postUpdate(callback) {
    this.hooks.post.update.push(callback);
  }
  preFind(callback) {
    this.hooks.pre.find.push(callback);
  }
  postFind(callback) {
    this.hooks.post.find.push(callback);
  }

  // @docs http://mongodb.github.io/node-mongodb-native/3.1/api/Collection.html#insertOne
  async insertOne(document: TSchema, options?: CollectionInsertOneOptions): Promise<InsertOneWriteOpResult> {
    this.hooks.pre.insert.forEach(callback => callback(document));
    d('preInsert', document);
    const response = await this.collection.insertOne(document, options);
    d('postInsert');
    this.hooks.post.insert.forEach(callback => callback(document, response));
    return response;
  }

  // @docs http://mongodb.github.io/node-mongodb-native/3.1/api/Collection.html#insertMany
  async insertMany(documents: TSchema[], options?: CollectionInsertManyOptions): Promise<InsertWriteOpResult> {
    this.hooks.pre.insert.forEach(callback => documents.forEach(callback));
    d('preInsertMany', documents);
    const response = await this.collection.insertMany(documents, options);
    d('postInsertMany');
    this.hooks.post.insert.forEach(callback => documents.forEach(callback));
    return response;
  }

  // @docs http://mongodb.github.io/node-mongodb-native/3.1/api/Collection.html#findOne
  async findOne(query: FilterQuery<TSchema>, options?: FindOneOptions): Promise<TSchema | null> {
    this.hooks.pre.find.forEach(callback => callback(query));
    d('preFindOne', query);
    const maybeDocument = await this.collection.findOne(query, options);
    d('postFindOne', maybeDocument);
    if (maybeDocument) {
      this.hooks.post.find.forEach(callback => callback(maybeDocument));
    }
    return maybeDocument;
  }

  // @docs http://mongodb.github.io/node-mongodb-native/3.1/api/Collection.html#find
  async find(query: FilterQuery<TSchema>, options?: FindOneOptions): Cursor<T> {
    this.hooks.pre.find.forEach(callback => callback(query));
    d('preFind', query);
    const documents = await this.collection.find(query, options).toArray();
    d('postFind', documents);
    this.hooks.post.find.forEach(callback => documents.forEach(callback));
    return documents;
  }
}
//

/*

  // const collection = database.collection('users');
  // const changeStream = collection.watch([{$match: {operationType: 'insert'}}]);
  // while (await changeStream.hasNext()) {
  //   const changeEvent = await changeStream.next();
  //   d(changeEvent.operationType, changeEvent.fullDocument);
  //   // process doc here
  // }
  */

/*
connect.Binary = core.BSON.Binary;
connect.Code = core.BSON.Code;
connect.Map = core.BSON.Map;
connect.DBRef = core.BSON.DBRef;
connect.Double = core.BSON.Double;
connect.Int32 = core.BSON.Int32;
connect.Long = core.BSON.Long;
connect.MinKey = core.BSON.MinKey;
connect.MaxKey = core.BSON.MaxKey;
connect.ObjectID = core.BSON.ObjectID;
connect.ObjectId = core.BSON.ObjectID;
connect.Symbol = core.BSON.Symbol;
connect.Timestamp = core.BSON.Timestamp;
connect.BSONRegExp = core.BSON.BSONRegExp;
connect.Decimal128 = core.BSON.Decimal128;
*/

/*
db.createCollection("students", {
   validator: {
      $jsonSchema: {
         bsonType: "object",
         required: [ "name", "year", "major", "gpa" ],
         properties: {
            name: {
               bsonType: "string",
               description: "must be a string and is required"
            },
            gender: {
               bsonType: "string",
               description: "must be a string and is not required"
            },
            year: {
               bsonType: "int",
               minimum: 2017,
               maximum: 3017,
               exclusiveMaximum: false,
               description: "must be an integer in [ 2017, 3017 ] and is required"
            },
            major: {
               enum: [ "Math", "English", "Computer Science", "History", null ],
               description: "can only be one of the enum values and is required"
            },
            gpa: {
               bsonType: [ "double" ],
               description: "must be a double and is required"
            }
         }
      }
   }
})
*/
