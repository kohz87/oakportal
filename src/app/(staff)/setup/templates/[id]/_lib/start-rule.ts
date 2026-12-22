import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { inferFieldType } from "@/lib/templates/fields/infer-field-type";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import type { SectionRule } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { ruleAnswers } from "./rule-answers";

// The rule a field starts with when it is chosen: its first answer when the answers are a list, Yes for a question the
// template does not ask yet (unless its name says date, time, amount or number), else "filled in".
export function startRule(field: string, specs: readonly FieldSpec[], doc: TiptapNode): SectionRule {
  if (!isCompanyDerivedKey(field) && inferFieldType(field, "") === "text" && !fieldsBySection(doc).some((use) => use.key === field)) return { field, op: "equals", value: "Yes" };
  const first = ruleAnswers(field, specs, doc)?.[0];
  return first ? { field, op: "equals", value: first.value } : { field, op: "truthy" };
}
