import type { Prisma } from "@/generated/prisma/client";
import type { getScopedDb } from "@/lib/db/scoped";
import { rewriteFieldKeyReferences } from "./rewrite-field-key-references";
import { rewriteSettingsKeyReferences } from "./rewrite-settings-key-references";
import { toInputJson } from "./to-input-json";
import { toJsonOrDbNull } from "./to-json-or-db-null";

// The transaction client the scoped database hands out (the same shape assert-form-title-free.ts uses).
type ScopedTx = Parameters<Parameters<ReturnType<typeof getScopedDb>["$transaction"]>[0]>[0];

// Inside the caller's transaction: renames the question's key, then rewrites every other question and the form settings that
// refer to the old key. The caller has checked that no answers are stored and writes the audit entry.
export async function applyFieldKeyRename(
  tx: ScopedTx,
  form: { id: string; settings: unknown },
  field: { id: string; key: string },
  newKey: string,
): Promise<void> {
  await tx.formField.update({ where: { id: field.id }, data: { key: newKey } });
  const others = await tx.formField.findMany({
    where: { formId: form.id, NOT: { id: field.id } },
    select: { id: true, condition: true, options: true, validation: true },
  });
  for (const row of others) {
    const changed = rewriteFieldKeyReferences(row, field.key, newKey);
    const data: { condition?: Prisma.InputJsonValue | typeof Prisma.DbNull; options?: Prisma.InputJsonValue | typeof Prisma.DbNull; validation?: Prisma.InputJsonValue | typeof Prisma.DbNull } = {};
    if (changed.condition !== undefined) data.condition = toJsonOrDbNull(changed.condition);
    if (changed.options !== undefined) data.options = toJsonOrDbNull(changed.options);
    if (changed.validation !== undefined) data.validation = toJsonOrDbNull(changed.validation);
    if (Object.keys(data).length > 0) await tx.formField.update({ where: { id: row.id }, data });
  }
  const settings = rewriteSettingsKeyReferences(form.settings, field.key, newKey);
  if (settings !== null) await tx.form.update({ where: { id: form.id }, data: { settings: toInputJson(settings) } });
}
