import bcrypt from 'bcrypt';
import {Model} from '@mongozest/core';
import {FilterQuery, UpdateQuery} from 'mongodb';

const DEFAULT_SALT_WORK_FACTOR = 10;

export interface PasswordPluginProps {
  password: string;
}

export interface PasswordPluginOptions {
  rounds?: number;
}

export default function hashPasswordPlugin<TSchema extends PasswordPluginProps>(
  model: Model<TSchema>,
  {rounds = DEFAULT_SALT_WORK_FACTOR}: PasswordPluginOptions = {}
) {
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
      if (!password) {
        throw new Error('Empty password');
      }
      const hashedPassword = await encryptPassword(password);
      insert.password = hashedPassword;
    }
  });
  model.pre('update', async (_filter: FilterQuery<TSchema>, update: UpdateQuery<TSchema>) => {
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
