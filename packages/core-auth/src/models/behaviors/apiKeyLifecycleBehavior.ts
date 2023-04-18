import {ApiKey} from '@joonca/typings';
import {Model} from '@mongozest/core';
import createError from 'http-errors';
import log from 'src/utils/logger';

export const apiKeyLifecycleBehavior = (model: Model<ApiKey>): void => {
  const apiKeyModel = model;
  const userModel = model.otherModel('User');

  model.addStatics({
    createKey: async (userId: string, customKey: string | undefined) => {
      log.info(`Admin is creating an API key for user with _id="${userId}"`);
      const foundApiKey = await apiKeyModel.findOne({user: userId});
      if (foundApiKey) {
        throw createError(409, 'An Api Key has already been generated for this user');
      }

      let result = {ok: 0, n: 0, nModified: 0};
      const session = model.startSession();
      session.startTransaction();
      try {
        const crypto = require('crypto');
        let key = crypto.randomBytes(44).toString('base64');
        if (customKey) {
          key = customKey;
        }
        const {result: apiKeyResult} = await apiKeyModel.insertOne({key, user: userId});
        await session.commitTransaction();
        session.endSession();
        result = apiKeyResult;
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }
      return result;
    },
    regenerateKey: async (userId: string) => {
      log.info(`Admin is regenerating the API key of user with _id="${userId}"`);
      const foundApiKey = await apiKeyModel.findOne({user: userId});
      if (!foundApiKey) {
        throw createError(404, 'No pre-existing API key found for this user');
      }

      let result = {ok: 0, n: 0, nModified: 0};
      const session = model.startSession();
      session.startTransaction();
      try {
        const crypto = require('crypto');
        const newKey = crypto.randomBytes(44).toString('base64');
        const {result: apiKeyResult} = await apiKeyModel.updateOne({user: userId}, {$set: {key: newKey}});
        await session.commitTransaction();
        session.endSession();
        result = apiKeyResult;
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }
      return result;
    },
    deleteKey: async (userId: string) => {
      log.info(`Admin is deleting API key of user with _id="${userId}"`);
      const foundApiKey = await apiKeyModel.findOne({user: userId});
      if (!foundApiKey) {
        throw createError(404, 'No existing API key found for this user');
      }

      let result = {ok: 0, n: 0, nModified: 0};
      const session = model.startSession();
      session.startTransaction();
      try {
        const {result: apiKeyResult} = await apiKeyModel.deleteOne({user: userId});

        await session.commitTransaction();
        session.endSession();
        result = apiKeyResult;
      } catch (err) {
        await session.abortTransaction();
        session.endSession();
        throw err;
      }
      return result;
    }
  });
};
