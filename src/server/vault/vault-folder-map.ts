import type { DocumentCategory } from "@/generated/prisma/enums";

// The Client folders view shows the mockup's seven folders. The vault has eleven categories, so each category is mapped
// onto a folder here; nothing is stored. Documents the mapping cannot place show in an extra "Other" folder, only when it
// has some, so no document is hidden.
export const VAULT_FOLDERS = ["Corporate secretarial", "Tax compliance", "Treasury", "Accounts payable", "Contracts", "Signed", "Screening"] as const;

export type VaultFolderName = (typeof VAULT_FOLDERS)[number];

export const VAULT_OTHER_FOLDER = "Other";

export type VaultFolderKey = VaultFolderName | typeof VAULT_OTHER_FOLDER;

// Category to folder. Payroll is filed with tax compliance (CPF, IR8A); receivables and financial reports with treasury;
// insurance and correspondence with contracts. A category left as "Other" shows in the extra folder.
export const CATEGORY_FOLDER: Record<DocumentCategory, VaultFolderKey> = {
  CORPORATE_SECRETARIAL: "Corporate secretarial",
  TAX_COMPLIANCE: "Tax compliance",
  PAYROLL: "Tax compliance",
  TREASURY: "Treasury",
  ACCOUNTS_RECEIVABLE: "Treasury",
  FINANCIAL_REPORTS: "Treasury",
  ACCOUNTS_PAYABLE: "Accounts payable",
  CONTRACTS: "Contracts",
  INSURANCE: "Contracts",
  CORRESPONDENCE: "Contracts",
  OTHER: VAULT_OTHER_FOLDER,
};

// Documents filed by e-signing carry these document types whatever their category.
export const SIGNED_DOCUMENT_TYPES: readonly string[] = ["E-signed document", "Signing certificate"];

// Screening has no category of its own: a document is screening when its type says so.
export const SCREENING_TYPE_PATTERN = /screening|kyc|sanction|\bpep\b|due diligence/i;
