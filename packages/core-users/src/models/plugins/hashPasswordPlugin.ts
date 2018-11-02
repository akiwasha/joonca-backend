import {Model} from '@mgcrea/mongozest';
import bcrypt from 'bcrypt';

const DEFAULT_SALT_WORK_FACTOR = 10;

export default function hashPasswordPlugin(model: Model, {rounds = DEFAULT_SALT_WORK_FACTOR} = {}) {
  const pattern = `^\\$2[ayb]\\$${rounds < 10 ? `0${rounds}` : rounds}\\$.{53}$`;

  model.addSchemaProperties({
    password: {bsonType: 'string', pattern, minLength: 60, maxLength: 60, select: false}
  });

  const encryptPassword = async (password: string) => {
    const salt = await bcrypt.genSalt(rounds);
    return bcrypt.hash(password, salt);
  };

  model.pre('insert', async (insert: T) => {
    if (insert.password) {
      const {password} = insert;
      const hashedPassword = await encryptPassword(password);
      insert.password = hashedPassword;
    }
  });
  model.pre('update', async (filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema> | TSchema) => {
    if (update.$set && update.$set.password) {
      const {password} = update.$set;
      const hashedPassword = await encryptPassword(password);
      update.$set.password = hashedPassword;
    }
  });

  model.addStatics({
    verifyPassword: async (actual: string, expected: string) => {
      return bcrypt.compare(actual, expected);
    }
  });
}
