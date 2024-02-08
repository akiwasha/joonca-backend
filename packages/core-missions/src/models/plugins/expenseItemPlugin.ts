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
    statusDate: {bsonType: 'date', required: true, default: () => new Date()},
    statusRole: {bsonType: 'string', required: true, enum: ['worker', 'client', 'admin'], default: 'worker'},
    statusHistory: {bsonType: 'array', required: false, items: expenseStatusHistoryItemSchema, default: []},
    isApproved: {bsonType: 'bool', default: false},
    isClosed: {bsonType: 'bool', default: false}, // no more status changes allowed
    approvedAt: {bsonType: 'date', required: false}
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
    log(`model.pre updateOne firing`);

    // fires whenever a new expenseItem is added
    if (update.$push && update.$push.expenseItems) {
      log(`expenseItemPlugin 1 firing`);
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

    //fires whenever an expenseItem is updated
    if (update.$set && update.$set['expenseItems.$']) {
      log(`expenseItemPlugin 2 firing`);
      const doc = await model.findOne(_filter, {projection: {expenseItems: 1}});
      if (!doc) {
        return;
      }
      const expenseItemSid = _filter['expenseItems._sid'];
      const expenseItem = doc.expenseItems.find((item) => item._sid === expenseItemSid);
      const {label, quantity, price, vatApplicable} = update.$set['expenseItems.$'];
      const {totalAmount, taxPercent, taxAmount, totalAmountIncludingTaxes} = calculateExpense({
        label,
        quantity,
        price,
        vatApplicable
      });
      const decimalQuantity = Decimal128.fromString(quantity.toString());
      const decimalPrice = Decimal128.fromString(price.toString());
      const decimalTotalAmount = Decimal128.fromString(totalAmount.toString());
      const decimalTaxPercent = Decimal128.fromString(taxPercent.toString());
      const decimalTaxAmount = Decimal128.fromString(taxAmount.toString());
      const decimalTotalAmountIncludingTaxes = Decimal128.fromString(totalAmountIncludingTaxes.toString());
      //calculate the sum of the other expenseItems
      const otherExpenseItems = doc.expenseItems.filter((item) => item._sid !== expenseItemSid);
      const decimalReportTotalAmount = Decimal128.fromString(
        (otherExpenseItems.reduce((acc, item) => acc + item.totalAmount, 0) + totalAmount).toString()
      );
      const decimalReportTaxAmount = Decimal128.fromString(
        (otherExpenseItems.reduce((acc, item) => acc + item.taxAmount, 0) + taxAmount).toString()
      );
      const decimalReportTotalAmountIncludingTaxes = Decimal128.fromString(
        (
          otherExpenseItems.reduce((acc, item) => acc + item.totalAmountIncludingTaxes, 0) + totalAmountIncludingTaxes
        ).toString()
      );
      Object.assign(update, {
        $set: {
          ...update.$set,
          totalAmount: decimalReportTotalAmount,
          taxAmount: decimalReportTaxAmount,
          totalAmountIncludingTaxes: decimalReportTotalAmountIncludingTaxes,
          ['expenseItems.$']: {
            ...expenseItem,
            ...update.$set['expenseItems.$'],
            quantity: decimalQuantity,
            price: decimalPrice,
            totalAmount: decimalTotalAmount,
            taxPercent: decimalTaxPercent,
            taxAmount: decimalTaxAmount,
            totalAmountIncludingTaxes: decimalTotalAmountIncludingTaxes
          }
        }
      });
    }

    // fires whenever a report is approved (therefore it will be closed too)
    if (update.$set?.isClosed) {
      delete update.$set;
      delete update.$push;
      delete update.$inc;
      const updateDate = new Date();
      update.$set = {
        status: 'approved',
        statusDate: updateDate,
        isApproved: true,
        isClosed: true,
        approvedAt: updateDate
      };
    }
  });
};
