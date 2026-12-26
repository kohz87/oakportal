import type { ScopedTx } from "@/lib/db/scoped-types";
import { repairOldConversion } from "@/lib/templates/old-conversion/repair-old-conversion";
import { cameFromOldConverter } from "./came-from-old-converter";

// The text of a template, or of a draft made from it, without the mistakes of an old conversion from Word; the same object when it has none, or was written here. The history of the template is only read when
// the text looks like one.
export async function repairConverted<T>(db: Pick<ScopedTx, "documentTemplateVersion">, templateId: string | null, text: T, repair: (text: T) => T = repairOldConversion): Promise<T> {
  const mended = repair(text);
  return mended === text || !(await cameFromOldConverter(db, templateId)) ? text : mended;
}
