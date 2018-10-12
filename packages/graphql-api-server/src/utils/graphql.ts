// tslint-disable

import {concatAST} from 'graphql/utilities';
import {mergeTypes} from 'merge-graphql-schemas';
import {Kind} from 'graphql';

/*
const _makeMergedFieldDefinitions = (merged, candidate) => _addCommentsToAST(candidate.fields)
  .reduce((fields, field) => {
    const original = merged.fields.find(base => base.name && typeof base.name.value !== 'undefined' &&
      field.name && typeof field.name.value !== 'undefined' &&
      base.name.value === field.name.value);
    if (!original) {
      fields.push(field);
    } else if (field.type.kind === 'NamedType') {
      if (field.type.name.value !== original.type.name.value) {
        throw new Error(
          `Conflicting types for ${merged.name.value}.${field.name.value}: ` +
          `${field.type.name.value} != ${original.type.name.value}`,
        );
      }
    } else if (field.type.kind === 'NonNullType' || field.type.kind === 'ListType') {
      const path = _getGraphQLPath('type.type.type.value', field, 'kind');
      const originalPath = _getGraphQLPath('type.type.type.value', original, 'kind');

      if (path !== originalPath) {
        throw new Error(
          `Conflicting types for ${merged.name.value}.${field.name.value}: ` +
          `${path} != ${originalPath}`,
        );
      }
    }

    // retain directives of both fields.
    if (original) {
      original.directives = original.directives.concat(field.directives);
    }
    return fields;
  }, merged.fields);

*/

const MERGEABLE_TYPES = ['Query', 'Mutation', 'Subscription'];

export const isObjectTypeDefinition = definition =>
  definition.kind === Kind.OBJECT_TYPE_DEFINITION ||
  definition.kind === Kind.INPUT_OBJECT_TYPE_DEFINITION ||
  definition.kind === Kind.SCALAR_TYPE_DEFINITION ||
  definition.kind === Kind.ENUM_TYPE_DEFINITION ||
  definition.kind === Kind.INTERFACE_TYPE_DEFINITION;

export const isMergeableTypeDefinition = definition =>
  isObjectTypeDefinition(definition) && MERGEABLE_TYPES.includes(definition.name.value);

export const mergeDefinition = (source, definition) => {
  return {
    kind: 'ObjectTypeDefinition',
    description: source.description,
    name: {...source.name},
    interfaces: [...source.interfaces, ...definition.interfaces],
    directives: [...source.directives, ...definition.directives],
    fields: [...source.fields, ...definition.fields]
  };
};

export const mergeAST = documents => {
  d(documents[0]);
  const objectTypes = documents.reduce(
    (objectTypesSoFar, nextDocument) => {
      const {definitions} = nextDocument;
      definitions.forEach(definition => {
        // Non mergeable type
        if (!isMergeableTypeDefinition(definition)) {
          objectTypesSoFar.Others.push(definition);
          return;
        }
        const {value: mergableType} = definition.name;
        // First-of-kind mergeable type
        if (!objectTypesSoFar[mergableType]) {
          objectTypesSoFar[mergableType] = {...definition};
          return;
        }
        // Actual merge of type
        objectTypesSoFar[mergableType] = mergeDefinition(objectTypesSoFar[mergableType], definition);
      });
      return objectTypesSoFar;
    },
    {
      Query: null,
      Mutation: null,
      Subscription: null,
      Others: []
    }
  );
  const mergedDefinitions = Object.keys(objectTypes).reduce((soFar, type) => {
    if (objectTypes[type]) {
      return soFar.concat(objectTypes[type]);
    }
    return soFar;
  }, []);
  return {kind: 'Document', definitions: mergedDefinitions};
};
