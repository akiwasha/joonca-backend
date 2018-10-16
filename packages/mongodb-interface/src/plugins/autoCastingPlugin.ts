import {get, has, set} from 'lodash';
import {ObjectId} from 'bson';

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
  model.preInsert(insert => {
    castedFields.forEach(function(fieldType, fieldPath) {
      if (has(insert, fieldPath)) {
        set(insert, fieldPath, castValueForType(get(insert, fieldPath), fieldType));
      }
    });
  });
}
