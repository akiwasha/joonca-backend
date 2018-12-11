import {Model} from '@mgcrea/mongozest';
import {has, get, set, isString, isUndefined} from 'lodash';
import {isURL} from 'validator';
// @types

// Handle schema defaults
export default function schemaFilePlugin(model: Model, {suffix = '_'} = {}) {
  const {collectionName} = model;
  const propsWithFile: Map<string, any> = new Map();
  model.post('initialize:property', (prop: {[s: string]: any} | string, path: string) => {
    if (isString(prop) || isUndefined(prop.file)) {
      return;
    }
    propsWithFile.set(path, prop.file);
    // would require preHooks zIndexes (to execute after)
    // prop.bsonType = 'boolean';
    // prop.validate = [isURL, 'invalid url'];
  });

  // Handle document insertion
  model.post('insert', async (insert: T, options, operation) => {
    if (!propsWithFile.size) {
      return;
    }
    const {ops} = operation.get('result');
    const inserted = ops[0];
    const {_id, _sid} = inserted;
    const propsWithFileArray = Array.from(propsWithFile.entries());
    await propsWithFileArray.reduce(async (promiseSoFar, entry) => {
      const soFar = await promiseSoFar;
      const [path, options] = entry;
      if (has(insert, path)) {
        const uri = get(insert, path).split('?')[0];
        const File = model.otherModel('File');
        // Activate pending file
        // @TODO http request to storage service!
        const {uri: nextUri, createdAt} = await File.activate({uri}, {id: _sid});
        // Update local uri ref accordingly (@TODO use populated _ids?)
        const docUri = `${nextUri}?t=${createdAt.getTime()}`;
        await model.updateOne({_id}, {$set: {[path]: docUri}});
        set(inserted, path, docUri);
      }
      return soFar;
    }, Promise.resolve());
  });

  model.post(
    'updateOne',
    async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema, options, operation) => {
      if (!propsWithFile.size) {
        return;
      }
      const result = operation.get('result');
      const propsWithFileArray = Array.from(propsWithFile.entries());
      await propsWithFileArray.reduce(async (promiseSoFar, entry) => {
        const soFar = await promiseSoFar;
        const [path, options] = entry;
        if (has(update.$set, path)) {
          const uri = get(update.$set, path).split('?')[0];
          const File = model.otherModel('File');
          // Activate pending file
          const {_sid} = await model.findOne(filter, {projection: {_sid: 1}});
          const activatedFile = await File.activate({uri}, {id: _sid});
          if (!activatedFile) {
            // Already activated?
            return;
          }
          const {uri: nextUri, createdAt} = activatedFile;
          const docUri = `${nextUri}?t=${createdAt.getTime()}`;
          // Update local uri ref accordingly (@TODO use populated _ids?)
          await model.updateOne(filter, {$set: {[path]: docUri}});
          set(result.value, path, docUri);
        }
        return soFar;
      }, Promise.resolve());
    }
  );
}

// export default function hashPasswordPlugin(model: Model, {rounds = DEFAULT_SALT_WORK_FACTOR} = {}) {
//   const pattern = `^\\$2[ayb]\\$${rounds < 10 ? `0${rounds}` : rounds}\\$.{53}$`;

//   model.addSchemaProperties({
//     password: {bsonType: 'string', pattern, minLength: 60, maxLength: 60, select: false}
//   });

//   const encryptPassword = async (password: string) => {
//     const salt = await bcrypt.genSalt(rounds);
//     return bcrypt.hash(password, salt);
//   };

//   model.pre('insert', async (insert: T) => {
//     if (insert.password) {
//       const {password} = insert;
//       const hashedPassword = await encryptPassword(password);
//       insert.password = hashedPassword;
//     }
//   });
//   model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
//     if (update.$set && update.$set.password) {
//       const {password} = update.$set;
//       const hashedPassword = await encryptPassword(password);
//       update.$set.password = hashedPassword;
//     }
//   });

//   model.addStatics({
//     verifyPassword: async (actual: string, expected: string) => {
//       return bcrypt.compare(actual, expected);
//     }
//   });
// }
