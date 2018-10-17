import {get, has, set} from 'lodash';
import {ObjectId} from 'bson';

// import {Long, Decimal128 as Decimal} from 'mongodb';

export default function autoCastingPlugin(model, options) {
  const {jsonSchema} = model;
  const castedFields = new Map([['group', 'objectId']]);
  const castValueForType = (value, type) => {
    switch (type) {
      case 'objectId':
        return new ObjectId(value);
      default:
        return value;
    }
  };
  model.pre('insert', (doc: T) => {
    castedFields.forEach(function(fieldType, fieldPath) {
      if (has(doc, fieldPath)) {
        set(doc, fieldPath, castValueForType(get(doc, fieldPath), fieldType));
      }
    });
  });
}
