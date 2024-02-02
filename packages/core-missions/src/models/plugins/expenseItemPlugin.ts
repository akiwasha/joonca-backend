import {ExpenseItem, ExpenseReport} from '@joonca/typings';
import {JsonSchema, Model, log} from '@mongozest/core';
import nanoid from 'nanoid';
import {EXPENSE_DEFAULT_STATUS, EXPENSE_STATUS_ENUM, expenseStatusHistoryItemSchema} from './expenseReportStatusPlugin';
import {calculateExpense} from 'src/utils/mission';
// import shortid from 'shortid';

export const expenseItemSchema: JsonSchema<ExpenseItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    _id: {bsonType: 'objectId'},
    _sid: {bsonType: 'string', default: () => nanoid()},
    label: {bsonType: 'string', required: true},
    quantity: {bsonType: 'decimal', required: true, default: 1},
    price: {bsonType: 'decimal', required: true},
    vatApplicable: {bsonType: 'bool', required: true},
    totalAmount: {bsonType: 'decimal', required: true},
    taxPercent: {bsonType: 'decimal', required: true},
    taxAmount: {bsonType: 'decimal', required: true},
    totalAmountIncludingTaxes: {bsonType: 'decimal', required: true},
    attachedFile: {bsonType: 'objectId', ref: 'File', required: false},
    status: {
      bsonType: 'string',
      required: true,
      enum: EXPENSE_STATUS_ENUM,
      default: EXPENSE_DEFAULT_STATUS
    },
    statusHistory: {bsonType: 'array', required: true, items: expenseStatusHistoryItemSchema, default: []}
  }
};

export const expenseItemPlugin = (model: Model<ExpenseReport>): void => {
  model.addSchemaProperties({
    expenseItems: {
      bsonType: 'array',
      required: true,
      minItems: 1,
      items: expenseItemSchema
    }
  });

  model.pre('insert', async (_operation, insert) => {
    log(`expenseItemPlugin.pre('insert'): ${JSON.stringify(insert)}`);
    if (insert.expenseItems) {
      const {label, quantity, price, vatApplicable} = insert.expenseItems[0];
      //@TODO get calculateTotals function from the invoice code ?
      const {totalAmount, taxPercent, taxAmount, totalAmountIncludingTaxes} = calculateExpense({
        label,
        quantity,
        price,
        vatApplicable
      });

      Object.assign(insert.expenseItems[0], {
        totalAmount,
        taxPercent,
        taxAmount,
        totalAmountIncludingTaxes
      });
      log(`expenseItemPlugin.pre('final insert'): ${JSON.stringify(insert)}`);
    }
  });

  model.pre('update', async (_operation, _filter, update) => {
    log(`expenseItemPlugin.pre('update'): ${JSON.stringify(update)}`);
    if (update.$set && update.$set.quantity && update.$set.price) {
      const {label, quantity, price, vatApplicable} = update.$set;
      const {totalAmount, taxPercent, taxAmount, totalAmountIncludingTaxes} = calculateExpense({
        label,
        quantity,
        price,
        vatApplicable
      });
      Object.assign(update.$set, {
        totalAmount,
        taxPercent,
        taxAmount,
        totalAmountIncludingTaxes
      });
    }
  });
};
