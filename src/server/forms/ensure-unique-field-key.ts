import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The first answer key not used in this form: base, then base_2, base_3 and so on.
export async function ensureUniqueFieldKey(ctx: Ctx, formId: string, base: string): Promise<string> {
  const existing = await getScopedDb(ctx).formField.findMany({ where: { formId }, select: { key: true } });
  const used = new Set(existing.map((field) => field.key));
  let candidate = base;
  for (let n = 2; used.has(candidate); n++) candidate = base + "_" + n;
  return candidate;
}
