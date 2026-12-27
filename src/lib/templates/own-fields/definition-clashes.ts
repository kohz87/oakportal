import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { definitionSpec } from "./definition-spec";
import type { FieldDefinition } from "./field-definition-schema";
import { sameKind } from "./same-kind";

export type DefinitionClash = { key: string; label: string; here: FieldSpec; there: FieldSpec };

// The fields that come in under a name that is there already for something else.
export function definitionClashes(here: readonly FieldSpec[], coming: Iterable<FieldDefinition>): DefinitionClash[] {
  const known = new Map(here.map((spec) => [spec.key, spec]));
  return [...coming].flatMap((field) => {
    const [mine, there] = [known.get(field.key), definitionSpec(field)];
    return mine && !sameKind(mine, there) ? [{ key: field.key, label: field.label, here: mine, there }] : [];
  });
}
