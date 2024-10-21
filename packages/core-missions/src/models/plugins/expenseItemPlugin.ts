import {ExpenseItem, ExpenseReport} from '@joonca/typings';
import {JsonSchema, Model, ObjectId} from '@mongozest/core';
import nanoid from 'nanoid';
import {EXPENSE_DEFAULT_STATUS, EXPENSE_STATUS_ENUM, expenseStatusHistoryItemSchema} from './expenseReportStatusPlugin';
import {calculateExpense, sumProperty, toDecimal128} from 'src/utils/mission';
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
    vatApplicable: {bsonType: 'bool', required: false},
    totalAmount: {bsonType: 'decimal', required: true},
    taxPercent: {bsonType: 'decimal', required: true},
    taxAmount: {bsonType: 'decimal', required: true},
    totalAmountIncludingTaxes: {bsonType: 'decimal', required: true},
    attachedFile: {bsonType: 'string', file: true, required: false},
    attachedFile2: {bsonType: 'string', file: true, required: false},
    attachedFile3: {bsonType: 'string', file: true, required: false},
    // attachedFiles: {bsonType: 'array', items: {bsonType: 'string', file: true}, maxItems: 3, required: false},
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
    approvedAt: {bsonType: 'date', required: false},
    isCategoricalExpense: {bsonType: 'bool', required: false}
  }
};

export const expenseItemPlugin = (model: Model<ExpenseReport>): void => {
  model.addSchemaProperties({
    expenseItems: {
      bsonType: 'array',
      required: true,
      minItems: 0,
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
            totalAmount: toDecimal128(totalAmount),
            taxPercent: toDecimal128(taxPercent),
            taxAmount: toDecimal128(taxAmount),
            totalAmountIncludingTaxes: toDecimal128(totalAmountIncludingTaxes)
          }
        ]
      });
    }
  });

  model.pre('updateOne', async (_operation, _filter, update) => {
    // fires whenever a new expenseItem is added
    if (update.$push && update.$push.expenseItems) {
      const {user} = update.$set;
      const {
        label,
        quantity,
        price,
        vatApplicable,
        status,
        statusRole,
        statusDate = new Date()
      } = update.$push.expenseItems;
      const {totalAmount, taxPercent, taxAmount, totalAmountIncludingTaxes} = calculateExpense({
        label,
        quantity,
        price,
        vatApplicable
      });
      const decimalTotalAmount = toDecimal128(totalAmount);
      const decimalTaxPercent = toDecimal128(taxPercent);
      const decimalTaxAmount = toDecimal128(taxAmount);
      const decimalTotalAmountIncludingTaxes = toDecimal128(totalAmountIncludingTaxes);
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
            totalAmountIncludingTaxes: decimalTotalAmountIncludingTaxes,
            statusHistory: [{status, date: statusDate, role: statusRole, user: new ObjectId(user)}]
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
      const decimalQuantity = toDecimal128(quantity);
      const decimalPrice = toDecimal128(price);
      const decimalTotalAmount = toDecimal128(totalAmount);
      const decimalTaxPercent = toDecimal128(taxPercent);
      const decimalTaxAmount = toDecimal128(taxAmount);
      const decimalTotalAmountIncludingTaxes = toDecimal128(totalAmountIncludingTaxes);

      const otherExpenseItems = doc.expenseItems.filter((item) => item._sid !== expenseItemSid);
      const decimalReportTotalAmount = toDecimal128(sumProperty(otherExpenseItems, 'totalAmount') + totalAmount);
      const decimalReportTaxAmount = toDecimal128(sumProperty(otherExpenseItems, 'taxAmount') + taxAmount);
      const decimalReportTotalAmountIncludingTaxes = toDecimal128(
        sumProperty(otherExpenseItems, 'totalAmountIncludingTaxes') + totalAmountIncludingTaxes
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

    if (update.$pull && update.$pull.expenseItems) {
      const expenseItemSid = update.$pull.expenseItems._sid;
      const doc = await model.findOne(_filter, {projection: {expenseItems: 1}});
      if (!doc) {
        return;
      }
      const otherExpenseItems = doc.expenseItems.filter((item) => item._sid !== expenseItemSid);
      const decimalReportTotalAmount = toDecimal128(sumProperty(otherExpenseItems, 'totalAmount'));
      const decimalReportTaxAmount = toDecimal128(sumProperty(otherExpenseItems, 'taxAmount'));
      const decimalReportTotalAmountIncludingTaxes = toDecimal128(
        sumProperty(otherExpenseItems, 'totalAmountIncludingTaxes')
      );
      Object.assign(update, {
        $pull: {expenseItems: {_sid: expenseItemSid}},
        $set: {
          totalAmount: decimalReportTotalAmount,
          taxAmount: decimalReportTaxAmount,
          totalAmountIncludingTaxes: decimalReportTotalAmountIncludingTaxes
        }
      });
    }

    // fires whenever a report is approved (therefore it will be closed too)
    if (update.$set?.isApproved) {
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
