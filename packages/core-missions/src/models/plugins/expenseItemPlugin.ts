import {ExpenseItem, ExpenseReport} from '@joonca/typings';
import {Decimal128} from 'mongodb';
import {JsonSchema, Model, ObjectId, log} from '@mongozest/core';
import nanoid from 'nanoid';
import {EXPENSE_DEFAULT_STATUS, EXPENSE_STATUS_ENUM, expenseStatusHistoryItemSchema} from './expenseReportStatusPlugin';
import {calculateExpense} from 'src/utils/mission';
// import shortid from 'shortid';

export const expenseItemSchema: JsonSchema<ExpenseItem> = {
  bsonType: 'object',
  additionalProperties: false,
  properties: {
    _id: {bsonType: 'objectId', required: true, default: () => new ObjectId()},
    _sid: {bsonType: 'string', required: true, default: () => nanoid()},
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
      required: false,
      enum: EXPENSE_STATUS_ENUM,
      default: EXPENSE_DEFAULT_STATUS
    },
    statusHistory: {bsonType: 'array', required: false, items: expenseStatusHistoryItemSchema, default: []}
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
    if (insert.expenseItems) {
      const {label, quantity, price, vatApplicable} = insert.expenseItems[0];

      const {totalAmount, taxPercent, taxAmount, totalAmountIncludingTaxes} = calculateExpense({
        label,
        quantity,
        price,
        vatApplicable
      });
      Object.assign(insert, {
        expenseItems: [
          {
            ...insert.expenseItems[0],
            totalAmount: Decimal128.fromString(totalAmount.toString()),
            taxPercent: Decimal128.fromString(taxPercent.toString()),
            taxAmount: Decimal128.fromString(taxAmount.toString()),
            totalAmountIncludingTaxes: Decimal128.fromString(totalAmountIncludingTaxes.toString())
          }
        ]
      });
    }
  });

  model.pre('updateOne', async (_operation, _filter, update) => {
    if (update.$push && update.$push.expenseItems) {
      const {label, quantity, price, vatApplicable} = update.$push.expenseItems;
      const {totalAmount, taxPercent, taxAmount, totalAmountIncludingTaxes} = calculateExpense({
        label,
        quantity,
        price,
        vatApplicable
      });
      const decimalTotalAmount = Decimal128.fromString(totalAmount.toString());
      const decimalTaxPercent = Decimal128.fromString(taxPercent.toString());
      const decimalTaxAmount = Decimal128.fromString(taxAmount.toString());
      const decimalTotalAmountIncludingTaxes = Decimal128.fromString(totalAmountIncludingTaxes.toString());
      Object.assign(update, {
        $push: {
          ...update.$push,
          expenseItems: {
            ...update.$push.expenseItems,
            _id: new ObjectId(),
            _sid: nanoid(),
            totalAmount: decimalTotalAmount,
            taxPercent: decimalTaxPercent,
            taxAmount: decimalTaxAmount,
            totalAmountIncludingTaxes: decimalTotalAmountIncludingTaxes
          }
        },
        //update the report's totals
        $inc: {
          totalAmount: decimalTotalAmount,
          taxAmount: decimalTaxAmount,
          totalAmountIncludingTaxes: decimalTotalAmountIncludingTaxes
        }
      });
    }
  });
};
