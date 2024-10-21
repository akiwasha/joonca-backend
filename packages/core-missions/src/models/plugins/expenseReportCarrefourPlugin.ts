import {CarrefourExpenseReportAdditionalDetails, ExpenseReport} from '@joonca/typings';
import {JsonSchema, Model} from '@mongozest/core';

export const expenseReportCarrefourSchema: JsonSchema<CarrefourExpenseReportAdditionalDetails> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    itinerary: {bsonType: 'string', required: false},
    kilometres: {bsonType: 'decimal', required: false}
  }
};

export const expenseReportCarrefourPlugin = (model: Model<ExpenseReport>): void => {
  model.addSchemaProperties({
    carrefourData: expenseReportCarrefourSchema
  });
};
