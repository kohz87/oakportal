// The columns of the vault queue that sort it (table column keys, so also the ?sort= values). Status, vendor, amount, dates read
// from the document and pages come from other tables and do not sort.
export const VAULT_SORT_KEYS = ["fileName", "companyName", "category", "subCategory", "documentType", "uploaded"] as const;
