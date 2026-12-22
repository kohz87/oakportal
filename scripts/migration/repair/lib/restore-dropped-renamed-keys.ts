import { rewriteFieldKeyReferences } from "@/server/forms/rewrite-field-key-references";
import type { RenamedKeyWarning } from "./restore-dropped-types";

// The restored questions whose options or validation name a question of the backup that the form does not have now (its key was
// renamed or removed since). The builder's own rename finds the references: a question that would change if `gone` were renamed
// names it. A show or hide rule on the question itself is checked elsewhere, and keeps the question out.
export function restoreDroppedRenamedKeys(
  formId: string,
  added: ReadonlyArray<Record<string, unknown>>,
  goneKeys: readonly string[],
): RenamedKeyWarning[] {
  return added.flatMap((data) =>
    goneKeys.flatMap((gone) => {
      const changed = rewriteFieldKeyReferences({ condition: null, options: data.options ?? null, validation: data.validation ?? null }, gone, gone + " (gone)");
      return changed.options === undefined && changed.validation === undefined ? [] : [{ formId, key: String(data.key), missing: gone }];
    }),
  );
}
