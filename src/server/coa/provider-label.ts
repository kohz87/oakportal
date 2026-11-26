import type { AccountingProvider } from "@/generated/prisma/client";

const LABELS: Record<AccountingProvider, string> = {
  XERO: "Xero",
  QUICKBOOKS: "QuickBooks",
  MYOB: "MYOB",
  SAGE: "Sage",
};

export function providerLabel(provider: AccountingProvider): string {
  return LABELS[provider];
}
