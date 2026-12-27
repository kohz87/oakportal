import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { sameKind } from "@/lib/templates/own-fields/same-kind";
import type { BatchTemplate } from "../sections/load-batch-templates";

// What the questions of a batch are for one of its documents. A field that was made in this document's own text is as that text has it: its name, its kind and its usual answer, whatever another template of the
// batch has under the same key. Any other is of the kind the batch has settled on, and never starts with the usual answer of another template.
export function documentSpecs(specs: readonly FieldSpec[], { placeholders, uses }: Pick<BatchTemplate, "placeholders" | "uses">): FieldSpec[] {
  const mine = new Map(readFieldSpecs(placeholders, uses.map(({ key }) => key)).map((spec) => [spec.key, spec]));
  return specs.map((spec) => {
    const here = mine.get(spec.key);
    if (here?.own) return { ...here, ...(spec.documentYear && sameKind(spec, here) ? { documentYear: true as const } : {}) };
    const { usual: _others, ...rest } = spec;
    void _others;
    return { ...rest, ...(here?.usual ? { usual: here.usual } : {}) };
  });
}
