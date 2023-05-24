import { Mission } from '@joonca/typings';
import { Model } from '@mongozest/core';


export const missionLocationPlugin = (model: Model<Mission>): void => {
  // delete previous location info when isRemote is updated to true
  model.pre('updateOne', async (_operation, _filter, update) => {
      if (update.$set) {
          const {isRemote} = update.$set;
        if (isRemote) {
          if (!update.$unset) {
              update.$unset = {}
          }
        Object.assign(update.$unset, { place:1, placeDetails: 1, placePrivacy: 1 })
       }
    }
  });
};
