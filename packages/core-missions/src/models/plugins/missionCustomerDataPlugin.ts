import {Mission, MissionCustomerDataPluginProps} from '@joonca/typings';
// import logger from '@joonca/utils-logger';
import {JsonSchemaProperties, Model} from '@mongozest/core';

const schemaProps: JsonSchemaProperties<MissionCustomerDataPluginProps> = {
  hasMissionCustomerData: {bsonType: 'bool', default: false},
  isCarrefourMission: {bsonType: 'bool', default: false},
  //related to Carrefour missions
  missionCustomerData: {
    bsonType: 'object',
    properties: {
      sessionNumber: {bsonType: 'string', required: false},
      versionDate: {bsonType: 'date', required: false}
    }
  }
};

export const missionCustomerDataPlugin = (model: Model<Mission>): void => {
  model.addSchemaProperties(schemaProps);

  // delete previous location info when isRemote is updated to true
  model.pre('insert', async (_operation, document) => {
    if (document) {
      if (document.isCarrefourMission && document.missionCustomerData) {
        // logger.info('Mission is a Carrefour mission');
        // logger.info(`missionCustomerData: ${JSON.stringify(document.missionCustomerData)}`);
      }
    }
  });
};
