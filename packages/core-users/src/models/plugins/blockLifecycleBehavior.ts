import {Block} from '@joonca/typings';
import {Model, ObjectId} from '@mongozest/core';

export const blockLifecycleBehavior = (model: Model<Block>): void => {
  const blockModel = model;

  model.addStatics({
    findActiveOrganizationBlock: async (organizationId: ObjectId) => {
      return blockModel.findOne({
        organization: organizationId
      });
    },
    findActiveUserBlock: async (userId: ObjectId) => {
      return blockModel.findOne({
        user: userId
      });
    },
    isUserOrOrganizationTotallyBlocked: async (userId: ObjectId, organizationId: ObjectId) => {
      const block = await blockModel.findOne({
        $or: [{user: userId}, {organization: organizationId}]
      });
      return block?.type === 'TOTAL';
    },
    isUserOrOrganizationPartiallyBlocked: async (userId: ObjectId, organizationId: ObjectId) => {
      const block = await blockModel.findOne({
        $or: [{user: userId}, {organization: organizationId}]
      });
      return block?.type === 'PARTIAL';
    },
    isUserOrOrganizationBlockedFromCreatingMissions: async (userId: ObjectId, organizationId: ObjectId) => {
      const block = await blockModel.findOne({
        $or: [{user: userId}, {organization: organizationId}]
      });
      return block?.blockedFeatures?.includes('CREATE_MISSIONS');
    }
  });
};
