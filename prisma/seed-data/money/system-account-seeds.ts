import type { AccountType } from "../../../src/generated/prisma/client";

export type SystemAccountSeed = {
  code: string;
  name: string;
  accountType: AccountType;
  parentCode: string | null;
  isHeader: boolean;
  isTaxApplicable: boolean;
  sortOrder: number;
};

// A standard chart for a Singapore SME, made up for the sample data. Parents come before their children.
export const SYSTEM_ACCOUNT_SEEDS: readonly SystemAccountSeed[] = [
  { code: "1000", name: "Current assets", accountType: "ASSET", parentCode: null, isHeader: true, isTaxApplicable: true, sortOrder: 1000 },
  { code: "1010", name: "Cash at bank", accountType: "ASSET", parentCode: "1000", isHeader: false, isTaxApplicable: true, sortOrder: 1010 },
  { code: "1020", name: "Petty cash", accountType: "ASSET", parentCode: "1000", isHeader: false, isTaxApplicable: true, sortOrder: 1020 },
  { code: "1100", name: "Trade receivables", accountType: "ASSET", parentCode: "1000", isHeader: false, isTaxApplicable: true, sortOrder: 1100 },
  { code: "1200", name: "Prepayments and deposits", accountType: "ASSET", parentCode: "1000", isHeader: false, isTaxApplicable: true, sortOrder: 1200 },
  { code: "1300", name: "GST receivable", accountType: "ASSET", parentCode: "1000", isHeader: false, isTaxApplicable: false, sortOrder: 1300 },
  { code: "1500", name: "Fixed assets", accountType: "ASSET", parentCode: null, isHeader: true, isTaxApplicable: true, sortOrder: 1500 },
  { code: "1510", name: "Office equipment", accountType: "ASSET", parentCode: "1500", isHeader: false, isTaxApplicable: true, sortOrder: 1510 },
  { code: "1520", name: "Accumulated depreciation", accountType: "ASSET", parentCode: "1500", isHeader: false, isTaxApplicable: false, sortOrder: 1520 },
  { code: "2000", name: "Current liabilities", accountType: "LIABILITY", parentCode: null, isHeader: true, isTaxApplicable: true, sortOrder: 2000 },
  { code: "2010", name: "Trade payables", accountType: "LIABILITY", parentCode: "2000", isHeader: false, isTaxApplicable: true, sortOrder: 2010 },
  { code: "2100", name: "Accruals", accountType: "LIABILITY", parentCode: "2000", isHeader: false, isTaxApplicable: true, sortOrder: 2100 },
  { code: "2200", name: "GST payable", accountType: "LIABILITY", parentCode: "2000", isHeader: false, isTaxApplicable: false, sortOrder: 2200 },
  { code: "2300", name: "CPF payable", accountType: "LIABILITY", parentCode: "2000", isHeader: false, isTaxApplicable: false, sortOrder: 2300 },
  { code: "2400", name: "Income tax payable", accountType: "LIABILITY", parentCode: "2000", isHeader: false, isTaxApplicable: false, sortOrder: 2400 },
  { code: "2500", name: "Amount due to directors", accountType: "LIABILITY", parentCode: "2000", isHeader: false, isTaxApplicable: false, sortOrder: 2500 },
  { code: "3000", name: "Equity", accountType: "EQUITY", parentCode: null, isHeader: true, isTaxApplicable: false, sortOrder: 3000 },
  { code: "3010", name: "Share capital", accountType: "EQUITY", parentCode: "3000", isHeader: false, isTaxApplicable: false, sortOrder: 3010 },
  { code: "3020", name: "Retained earnings", accountType: "EQUITY", parentCode: "3000", isHeader: false, isTaxApplicable: false, sortOrder: 3020 },
  { code: "4000", name: "Revenue", accountType: "REVENUE", parentCode: null, isHeader: true, isTaxApplicable: true, sortOrder: 4000 },
  { code: "4010", name: "Corporate secretarial fees", accountType: "REVENUE", parentCode: "4000", isHeader: false, isTaxApplicable: true, sortOrder: 4010 },
  { code: "4020", name: "Tax compliance fees", accountType: "REVENUE", parentCode: "4000", isHeader: false, isTaxApplicable: true, sortOrder: 4020 },
  { code: "4030", name: "Accounting and bookkeeping fees", accountType: "REVENUE", parentCode: "4000", isHeader: false, isTaxApplicable: true, sortOrder: 4030 },
  { code: "4040", name: "Disbursements recovered", accountType: "REVENUE", parentCode: "4000", isHeader: false, isTaxApplicable: true, sortOrder: 4040 },
  { code: "4900", name: "Other income", accountType: "REVENUE", parentCode: "4000", isHeader: false, isTaxApplicable: true, sortOrder: 4900 },
  { code: "6000", name: "Operating expenses", accountType: "EXPENSE", parentCode: null, isHeader: true, isTaxApplicable: true, sortOrder: 6000 },
  { code: "6010", name: "Salaries and wages", accountType: "EXPENSE", parentCode: "6000", isHeader: false, isTaxApplicable: false, sortOrder: 6010 },
  { code: "6020", name: "CPF contributions", accountType: "EXPENSE", parentCode: "6000", isHeader: false, isTaxApplicable: false, sortOrder: 6020 },
  { code: "6100", name: "Rent", accountType: "EXPENSE", parentCode: "6000", isHeader: false, isTaxApplicable: true, sortOrder: 6100 },
  { code: "6200", name: "Professional fees", accountType: "EXPENSE", parentCode: "6000", isHeader: false, isTaxApplicable: true, sortOrder: 6200 },
  { code: "6300", name: "Bank charges", accountType: "EXPENSE", parentCode: "6000", isHeader: false, isTaxApplicable: true, sortOrder: 6300 },
  { code: "6400", name: "Government fees (ACRA and IRAS)", accountType: "EXPENSE", parentCode: "6000", isHeader: false, isTaxApplicable: false, sortOrder: 6400 },
  { code: "6500", name: "Software subscriptions", accountType: "EXPENSE", parentCode: "6000", isHeader: false, isTaxApplicable: true, sortOrder: 6500 },
  { code: "6600", name: "Depreciation", accountType: "EXPENSE", parentCode: "6000", isHeader: false, isTaxApplicable: false, sortOrder: 6600 },
  { code: "6900", name: "Sundry expenses", accountType: "EXPENSE", parentCode: "6000", isHeader: false, isTaxApplicable: true, sortOrder: 6900 },
];
