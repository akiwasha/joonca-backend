import createError from 'http-errors';
import JSON5 from 'json5';
import {isString, mapValues, pick} from 'lodash';
import {ObjectId} from 'mongodb';

const strictJSON = false;

export const parseQueryParam = (value: any, key: string) => {
  if (!isString(value) || !/^[\[\{]/.test(value)) {
    return value;
  }
  try {
    return (strictJSON ? JSON : JSON5).parse(value);
  } catch (err) {
    throw createError(400, `Failed to parse query field=\`${key}\``);
  }
};

export const castQueryParam = (value: any, key: string) => {
  switch (key) {
    case 'filter': {
      if (value._id) {
        value._id = ObjectId.createFromHexString(value);
      }
      return value;
    }
    case 'limit':
    case 'skip':
    case 'min':
    case 'max':
      return value * 1;
    default:
      return value;
  }
};

export const parseQueryParams = (query: Record<string, string>) => {
  const whitelist = ['filter', 'projection', 'limit', 'min', 'max', 'sort', 'skip'];
  return mapValues(mapValues(pick(query, whitelist), parseQueryParam), castQueryParam);
};
