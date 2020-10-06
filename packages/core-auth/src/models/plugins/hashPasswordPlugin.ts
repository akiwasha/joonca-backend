import {Model} from '@mongozest/core';
import bcrypt from 'bcrypt';

const DEFAULT_SALT_WORK_FACTOR = 10;

export type PasswordPluginSchema = {
  password: string;
};

export type PasswordPluginOptions = {
  rounds?: number;
};

export const hashPasswordPlugin = <TSchema extends PasswordPluginSchema>(
  model: Model<TSchema>,
  {rounds = DEFAULT_SALT_WORK_FACTOR}: PasswordPluginOptions = {}
): void => {
  const pattern = `^\\$2[ayb]\\$${rounds < 10 ? `0${rounds}` : rounds}\\$.{53}$`;

  model.addSchemaProperties({
    password: {bsonType: 'string', pattern, minLength: 60, maxLength: 60, select: false}
  });

  const encryptPassword = async (password: string) => {
    const salt = await bcrypt.genSalt(rounds);
    return bcrypt.hash(password, salt);
  };

  model.pre('insert', async (_op, insert) => {
    if (insert.password) {
      const {password} = insert;
      if (!password) {
        throw new Error('Empty password');
      }
      const hashedPassword = await encryptPassword(password);
      insert.password = hashedPassword;
    }
  });
  model.pre('update', async (_op, _filter, update) => {
    const setUpdate = update.$set;
    if (setUpdate && setUpdate.password) {
      const {password} = setUpdate;
      const hashedPassword = await encryptPassword(password);
      setUpdate.password = hashedPassword;
    }
  });

  model.addStatics({
    verifyPassword: async (actual: string, expected: string) => {
      return bcrypt.compare(actual, expected);
    }
  });
};
