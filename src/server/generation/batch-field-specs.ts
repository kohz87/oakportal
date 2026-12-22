import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { mergeFieldSpecs } from "@/lib/templates/fields/merge-field-specs";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import type { BatchTemplate } from "./sections/load-batch-templates";

// One type per typed value across the templates of a batch that use it (as the wizard merges them), so a value is checked once and
// prints the same in every document. The templates are in the batch's own order, so two that both set a type always resolve the same
// way. keys null means every value the templates ask for.
export function batchFieldSpecs(templates: readonly Pick<BatchTemplate, "placeholders" | "uses">[], keys: readonly string[] | null): FieldSpec[] {
  return mergeFieldSpecs(
    templates.map(({ placeholders, uses }) => {
      // A template that does not ask for a value has no say in its type: it could only guess one from the key.
      const asked = uses.map((use) => use.key);
      return readFieldSpecs(placeholders, keys ? keys.filter((key) => asked.includes(key)) : asked);
    }),
  );
}
