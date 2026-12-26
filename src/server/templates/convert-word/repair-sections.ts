import type { ScopedTx } from "@/lib/db/scoped-types";
import { repairOldConversion } from "@/lib/templates/old-conversion/repair-old-conversion";
import { oldConverterSections } from "./old-converter-sections";

// Library sections, or versions of them, without the mistakes of an old conversion, for whoever opens, prints or copies one: the same as repairConverted for a template. The histories are only read when a text looks
// like one, and what was written here stays as it is.
export async function repairSections<T extends { id: string; contentJson: unknown }>(db: Pick<ScopedTx, "documentTemplateVersion">, rows: readonly T[]): Promise<T[]> {
  const mended = rows.map((row) => repairOldConversion(row.contentJson));
  if (mended.every((contentJson, at) => contentJson === rows[at]!.contentJson)) return [...rows];
  const old = await oldConverterSections(db);
  return rows.map((row, at) => (old.has(row.id) && mended[at] !== row.contentJson ? { ...row, contentJson: mended[at] } : row));
}
