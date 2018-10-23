// @docs https://docs.mongodb.com/manual/reference/operator/query/type/#document-type-available-types

import {get, has, set} from 'lodash';
import {Long, ObjectId, Decimal128 as Decimal, Int32 as Int} from 'mongodb';
import {toString, toNumber, toInteger, toSafeInteger} from 'lodash';

const CASTABLE_TYPES = ['objectId', 'long', 'decimal', 'int', 'date'];

const castValueForType = (value, type) => {
  switch (type) {
    case 'objectId':
      return ObjectId.createFromHexString(toString(value));
    case 'long':
      return Long.fromNumber(toNumber(value));
    case 'decimal':
      return Decimal.fromString(toString(value));
    case 'int':
      return new Int(toSafeInteger(value));
    case 'date':
      return new Date(value);
    default:
      return value;
  }
};

export default function autoCastingPlugin(
  model,
  {ignoredKeys = ['_id'], castableTypes = CASTABLE_TYPES} = {}
) {
  // Helper recursively parsing schema to find path where values should be casted
  const parseSchemaProperties = (properties, initialValue = {}, prevPath = '') => {
    return Object.keys(properties).reduce((soFar, key) => {
      const nextKey = prevPath ? `${prevPath}.${key}` : key;
      // Ignore specific keys
      if (ignoredKeys.includes(nextKey)) {
        return soFar;
      }
      const {bsonType, properties: childProperties} = properties[key];
      // Nested object case
      const isNestedObjectSchema = bsonType === 'object' && childProperties;
      if (isNestedObjectSchema) {
        return parseSchemaProperties(childProperties, soFar, nextKey);
      }
      // Leaf case
      if (castableTypes.includes(bsonType)) {
        soFar[nextKey] = bsonType;
      }
      return soFar;
    }, initialValue);
  };

  let castableProperties = {};
  model.post('initialize', () => {
    const {jsonSchema} = model;
    castableProperties = parseSchemaProperties(jsonSchema.properties);
  });

  model.pre('insert', (doc: T) => {
    Object.keys(castableProperties).forEach(propPath => {
      const bsonType = castableProperties[propPath];
      if (has(doc, propPath)) {
        set(doc, propPath, castValueForType(get(doc, propPath), bsonType));
      }
    });
  });
}
