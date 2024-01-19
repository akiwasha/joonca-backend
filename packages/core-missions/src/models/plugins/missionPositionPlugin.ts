import {Mission, Position} from '@joonca/typings';
import {Model, ObjectId} from '@mongozest/core';
import designationLabelMap from 'src/assets/designationLabelMap.json';
import designationProfessionMap from 'src/assets/designationProfessionMap.json';
import createError from 'http-errors';

export const missionPositionPlugin = (model: Model<Mission>): void => {
  const positionModel = model.otherModel<Position>('Position');

  const getPositionIdForDesignation = async (
    designation: string,
    options: {isCustomPosition: boolean}
  ): Promise<ObjectId> => {
    const {isCustomPosition} = options;
    const position = await positionModel.findOne({designation}, {projection: {_id: 1}});
    if (position) {
      return position._id;
    }
    let name;
    let profession;
    if (!isCustomPosition) {
      name = designationLabelMap[designation as keyof typeof designationLabelMap];
      profession = designationProfessionMap[designation as keyof typeof designationProfessionMap];
      if (!name || !profession) {
        throw createError(400);
      }
    } else {
      name = designation;
      designation = designation;
      profession = designation;
    }
    const {insertedId} = await positionModel.insertOne({
      name,
      designation,
      profession,
      category: isCustomPosition ? 'Unknown' : profession.slice(0, 3),
      isCustomPosition,
      ...(isCustomPosition && {description: designation})
    });
    return insertedId;
  };

  // React to status
  model.pre('insert', async (_operation, document) => {
    if (document) {
      if (document.designation && !document.isCustomPosition) {
        const {designation, isCustomPosition: _} = document;
        const positionId = await getPositionIdForDesignation(designation, {isCustomPosition: false});
        delete document.designation;
        delete document.customPosition;
        delete document.isCustomPosition;
        document.position = positionId;
      }
      if (document.customPosition && document.isCustomPosition) {
        const {customPosition, isCustomPosition: _} = document;
        const positionId = await getPositionIdForDesignation(customPosition, {isCustomPosition: true});
        delete document.designation;
        delete document.customPosition;
        delete document.isCustomPosition;
        document.position = positionId;
      }
    }
  });

  // React to status updates
  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$set) {
      if (update.$set.isCustomPosition && update.$set.customPosition) {
        const {customPosition, isCustomPosition, designation, ...otherProps} = update.$set;
        const positionId = await getPositionIdForDesignation(customPosition, {isCustomPosition: true});
        update.$set = {...otherProps, position: positionId};
        delete update.$set.customPosition;
        delete update.$set.isCustomPosition;
        delete update.$set.designation;
      }
      if (!update.$set.isCustomPosition && update.$set.designation) {
        const {designation, customPosition, isCustomPosition, ...otherProps} = update.$set;
        const positionId = await getPositionIdForDesignation(designation, {isCustomPosition: false});
        update.$set = {...otherProps, position: positionId};
        delete update.$set.customPosition;
        delete update.$set.isCustomPosition;
        delete update.$set.designation;
      }
    }
  });
};
