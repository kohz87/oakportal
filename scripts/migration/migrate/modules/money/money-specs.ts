import { SOURCE_MONEY } from "../../source-map/source-money";
import type { TableSpec } from "../../engine/types";
import { centsRule } from "../../rules/cents-rule";
import { shapeAgreementFeeLineRows } from "../../rules/shape-agreement-fee-line-rows";
import { globalIdRule } from "../../rules/global-id-rule";
import { accountCodeRule } from "./account-code-rule";

// Exchange rates, the chart of accounts, service agreements and billing. Oakcloud's global rates and system accounts
// (no tenant) are copied into this workspace with their own ids. Amounts become integer cents.
export const MONEY_SPECS: TableSpec[] = [
  { target: "ExchangeRate", source: "ExchangeRate", map: SOURCE_MONEY, scope: "tenant-or-null", rules: [globalIdRule()] },
  {
    target: "ChartOfAccount",
    source: "ChartOfAccount",
    map: SOURCE_MONEY,
    scope: "tenant-or-null",
    rules: [globalIdRule(), accountCodeRule()],
    keyFields: ["workspaceId", "code"],
    unique: [["code"]],
  },
  { target: "ChartOfAccountsMapping", source: "ChartOfAccountsMapping", map: SOURCE_MONEY, scope: "tenant" },
  { target: "ServiceAgreement", source: "ServiceAgreement", map: SOURCE_MONEY, scope: "tenant" },
  { target: "ServiceAgreementEntity", source: "ServiceAgreementEntity", map: SOURCE_MONEY, scope: "tenant" },
  { target: "ServiceAgreementItem", source: "ServiceAgreementItem", map: SOURCE_MONEY, scope: "tenant" },
  { target: "ServiceAgreementItemEntity", source: "ServiceAgreementItemEntity", map: SOURCE_MONEY, scope: "tenant" },
  { target: "ServiceAgreementFeeLine", source: "ServiceAgreementFeeLine", map: SOURCE_MONEY, scope: "tenant", shapeRows: shapeAgreementFeeLineRows, rules: [centsRule("amount", "amountCents")], drop: ["amount"] },
  { target: "ServiceVariantFeeTemplate", source: "ServiceVariantFeeTemplate", map: SOURCE_MONEY, scope: "tenant", rules: [centsRule("defaultAmount", "defaultAmountCents")], drop: ["defaultAmount"] },
  { target: "ClientServiceFeeLine", source: "ClientServiceFeeLine", map: SOURCE_MONEY, scope: "tenant", rules: [centsRule("amount", "amountCents")], drop: ["amount"] },
  {
    target: "BillingOccurrence",
    source: "BillingOccurrence",
    map: SOURCE_MONEY,
    scope: "tenant",
    rules: [centsRule("baseAmount", "baseAmountCents"), centsRule("operativeAmount", "operativeAmountCents")],
    drop: ["baseAmount", "operativeAmount"],
  },
  { target: "BillingCoverageIssue", source: "BillingCoverageIssue", map: SOURCE_MONEY, scope: "tenant" },
];
