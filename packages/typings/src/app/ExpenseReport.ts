import {
  Document,
  Enrollment,
  ExpenseItemStatusPluginProps,
  ExpenseReportStatusPluginProps,
  File,
  ForeignRef,
  Invoice,
  Mission,
  Organization,
  User,
  Worker
} from '..';

export type ExpenseReport = Document &
  ExpenseReportStatusPluginProps & {
    mission: ForeignRef<Mission>;
    enrollment: ForeignRef<Enrollment>;
    worker: ForeignRef<Worker>;
    user: ForeignRef<User>;
    organization: ForeignRef<Organization>;
    invoice?: ForeignRef<Invoice>;
    totalAmount: number;
    taxAmount: number;
    totalAmountIncludingTaxes: number;
    expenseItems: ExpenseItem[];
  };

export type ExpenseItem = Required<Expense> &
  ExpenseItemStatusPluginProps & {
    _sid: string;
    attachedFile?: ForeignRef<File>;
  };

export type Expense = {
  label: string;
  quantity: number;
  price: number;
  vatApplicable: boolean;
  taxPercent?: number;
  taxAmount?: number;
  totalAmount?: number;
  totalAmountIncludingTaxes?: number;
};
