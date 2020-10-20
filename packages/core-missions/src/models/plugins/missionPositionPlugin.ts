import {Mission, Position} from '@joonca/typings';
import {Model, ObjectId} from '@mongozest/core';
import designationLabelMap from 'src/assets/designationLabelMap.json';
import designationProfessionMap from 'src/assets/designationProfessionMap.json';
import createError from 'http-errors';

export const missionPositionPlugin = (model: Model<Mission>): void => {
  const positionModel = model.otherModel<Position>('Position');

  const getPositionIdForDesignation = async (designation: string): Promise<ObjectId> => {
    const position = await positionModel.findOne({designation}, {projection: {_id: 1}});
    if (position) {
      return position._id;
    }
    const name = designationLabelMap[designation as keyof typeof designationLabelMap];
    const profession = designationProfessionMap[designation as keyof typeof designationProfessionMap];
    if (!name || !profession) {
      throw createError(400);
    }
    const {insertedId} = await positionModel.insertOne({
      name,
      designation,
      profession,
      category: profession.slice(0, 3)
    });
    return insertedId;
  };

  // React to status
  model.pre('insert', async (_operation, document) => {
    if (document && document.designation) {
      const {designation} = document;
      const positionId = await getPositionIdForDesignation(designation);
      delete document.designation;
      document.position = positionId;
    }
  });

  // React to status updates
  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set && update.$set.designation) {
      const {designation, ...otherProps} = update.$set;
      const positionId = await getPositionIdForDesignation(designation);
      update.$set = {...otherProps, position: positionId};
    }
  });
};
