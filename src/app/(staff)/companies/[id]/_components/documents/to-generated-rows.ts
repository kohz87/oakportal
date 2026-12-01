import { formatDate } from "@/lib/time/format-date";
import type { CompanyGeneratedRow } from "./load-company-generated";
import type { VaultRow } from "./to-vault-rows";

// The generated documents as rows of the Documents table, in the category "Generated".
export function toGeneratedRows(rows: readonly CompanyGeneratedRow[]): VaultRow[] {
  return rows.map((row) => ({
    id: "generated-" + row.id,
    name: row.title,
    source: row.templateName ? "Generated from " + row.templateName : "Generated in Oakportal",
    category: "Generated",
    date: formatDate(row.updatedAt),
    dateMs: row.updatedAt.getTime(),
    status: row.status,
    href: "/documents/generated/" + row.id,
  }));
}
