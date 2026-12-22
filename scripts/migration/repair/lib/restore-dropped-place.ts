import type { MigrationContext } from "../../migrate/context/types";
import { readSourceRows } from "../../migrate/engine/read-source-rows";
import type { TableSpec } from "../../migrate/engine/types";
import { restoreDroppedAsQuestion as asQuestion } from "./restore-dropped-as-question";
import { orderFormQuestions, type OrderQuestion } from "./restore-dropped-order-form";
import { restoreDroppedRefuse } from "./restore-dropped-refuse";
import { restoreDroppedRenamedKeys } from "./restore-dropped-renamed-keys";
import type { PlacedQuestion, RefusedQuestion, RenamedKeyWarning, RestoreRow } from "./restore-dropped-types";

// Decides where each lost question goes on its form: after the nearest question above it in the backup that is still there,
// then the whole form is numbered 1, 2, 3 ... (as the builder does). A question the builder's own checks would refuse is
// left out and named. Writes nothing; the new order is returned for the write step.
export async function restoreDroppedPlace(
  ctx: MigrationContext,
  spec: TableSpec,
  rows: RestoreRow[],
): Promise<{ rows: RestoreRow[]; orders: Array<{ formId: string; ids: string[] }>; placed: PlacedQuestion[]; refused: RefusedQuestion[]; checkOrder: string[]; renamed: RenamedKeyWarning[] }> {
  const result = { rows: [] as RestoreRow[], orders: [] as Array<{ formId: string; ids: string[] }>, placed: [] as PlacedQuestion[], refused: [] as RefusedQuestion[], checkOrder: [] as string[], renamed: [] as RenamedKeyWarning[] };
  const formIds = [...new Set(rows.map((r) => String(r.data.formId)))];
  if (formIds.length === 0) return result;
  const backupRows = (await readSourceRows(ctx.source, spec, ctx.sourceTenantId)).filter((r) => formIds.includes(String(r.formId)));
  for (const formId of formIds) {
    const form = await ctx.target.form.findFirst({ where: { id: formId, workspaceId: ctx.workspaceId }, select: { title: true, status: true } });
    if (form === null) continue;
    const survivors = (await ctx.target.formField.findMany({ where: { formId }, select: { id: true, key: true, label: true, type: true, inputType: true, validation: true, condition: true, position: true } })).map(asQuestion);
    const mine = rows.filter((r) => String(r.data.formId) === formId);
    const lost = mine.map((r) => asQuestion(r.data));
    const backup = backupRows.filter((r) => String(r.formId) === formId).map(asQuestion);
    const { ordered, scrambled } = orderFormQuestions(backup, survivors, lost);
    const refused = restoreDroppedRefuse(ordered, survivors, new Set(lost.map((q) => q.id)));
    const kept = ordered.filter((q) => !refused.has(q.id));
    const keptIds = kept.map((q) => q.id);
    const name = (q: OrderQuestion) => q.label?.trim() || q.key;
    if (scrambled) result.checkOrder.push(form.title);
    for (const q of lost) {
      if (refused.has(q.id)) result.refused.push({ form: form.title, label: name(q), key: q.key, why: refused.get(q.id)! });
      else {
        const row = mine.find((r) => String(r.data.id) === q.id)!;
        const above = kept[keptIds.indexOf(q.id) - 1];
        result.placed.push({ form: form.title, status: String(form.status), label: name(q), key: q.key, required: row.data.isRequired === true, follows: above === undefined ? null : name(above), onDeleted: row.onDeleted });
        result.rows.push({ ...row, data: { ...row.data, position: keptIds.indexOf(q.id) + 1 } });
      }
    }
    const onForm = new Set(kept.map((q) => q.key));
    const added = mine.filter((r) => !refused.has(String(r.data.id))).map((r) => r.data);
    result.renamed.push(...restoreDroppedRenamedKeys(formId, added, backup.map((q) => q.key).filter((key) => !onForm.has(key))));
    if (kept.length > survivors.length) result.orders.push({ formId, ids: keptIds });
  }
  return result;
}
