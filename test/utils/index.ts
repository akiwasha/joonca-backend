import {omit} from 'lodash';

export * from './app';
export * from './db';
export * from './queue';

export const omitDynamicFields = (doc: {[s: string]: any}) => omit(doc, '_id', '_sid', 'updatedAt', 'createdAt');
