import {get, has, set} from 'lodash';
import {Long, ObjectId} from 'mongodb';

// import {Long, Decimal128 as Decimal} from 'mongodb';

const castValueForType = (value, type) => {
  switch (type) {
    case 'objectId':
      return new ObjectId(value);
    case 'long':
      return new Long(value);
    default:
      return value;
  }
};

export default function autoCastingPlugin(model, options) {
  const {jsonSchema} = model;
  const castedFields = new Map([['group', 'objectId'], ['size', 'long']]);
  model.pre('insert', (doc: T) => {
    castedFields.forEach(function(fieldType, fieldPath) {
      if (has(doc, fieldPath)) {
        set(doc, fieldPath, castValueForType(get(doc, fieldPath), fieldType));
      }
    });
  });
}
