import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { readOakDocAskedTags } from "@/lib/templates/oak-doc/read-oak-doc-asked-tags";
import { askedFieldKeys } from "./asked-field-keys";

// One type per typed value across the templates of a batch that use it (as the wizard merges them), so a value is checked once and
// prints the same in every document. A template archived after the batch started still counts. keys null means every
// value the templates ask for.
export async function loadBatchFieldSpecs(ctx: Ctx, templateIds: readonly string[], keys: readonly string[] | null): Promise<FieldSpec[]> {
  if (keys?.length === 0) return [];
  const rows = await getScopedDb(ctx).documentTemplate.findMany({ where: { id: { in: [...templateIds] } }, select: { id: true, placeholders: true, contentJson: true, category: true } });
  // In the batch's own order, so two templates that both set a type always resolve the same way.
  const ordered = templateIds.flatMap((id) => rows.filter((row) => row.id === id));
  return mergeFieldSpecs(
    ordered.map((row) => {
      // A template that does not ask for a value has no say in its type: it could only guess one from the key.
      const asked = askedFieldKeys(row.placeholders, isOakDocTemplate(row.contentJson) ? { customTags: readOakDocAskedTags(row.contentJson, row.category) } : null);
      return readFieldSpecs(row.placeholders, keys ? keys.filter((key) => asked.includes(key)) : asked);
    }),
  );
}
