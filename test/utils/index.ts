import {omit} from 'lodash';

export * from './app';
export * from './db';
export * from './models';
export * from './queue';

export const omitDynamicFields = (doc: {[s: string]: any}, ...extraFields: string[]) =>
  omit(doc, '_id', '_sid', 'updatedAt', 'createdAt', 'hasAcceptedTermsAt', ...extraFields);
