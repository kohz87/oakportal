import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { PERSON_GROUPS, type CompanyQuestion } from "./company-answer-types";
import { personBaseKey } from "./person-base-key";
import { PERSON_DETAIL_NAMES } from "./person-detail-names";

// Parts a batch's values into the ones asked once for every company (shared) and the person and fee questions each company answers for
// itself. A value the picked person supplies ("nominee.address" beside "nominee.name") is in neither list: it belongs to its question.
// Every spec ends up in exactly one place.
export function splitCompanyQuestions(specs: readonly FieldSpec[]): { shared: FieldSpec[]; questions: CompanyQuestion[] } {
  const supplied = new Map<string, FieldSpec[]>();
  const taken = new Set<string>();
  for (const spec of specs) {
    if (spec.type !== "person") continue;
    const base = personBaseKey(spec.key);
    const names = new Set(PERSON_DETAIL_NAMES.map((name) => base + "." + name));
    const details = specs.filter((other) => other.type !== "person" && other.type !== "fee" && names.has(other.key) && !taken.has(other.key));
    details.forEach((detail) => taken.add(detail.key));
    supplied.set(spec.key, details);
  }
  const questions = specs.flatMap((spec): CompanyQuestion[] => {
    if (spec.type === "fee") return [{ key: spec.key, label: spec.label, type: "fee", service: spec.choices[0]?.value ?? null }];
    if (spec.type !== "person") return [];
    const groups = PERSON_GROUPS.filter((group) => spec.choices.some((choice) => choice.value === group));
    // Only a person can be a director or a secretary, so a question that names either leaves companies out.
    const peopleOnly = groups.includes("directors") || groups.includes("secretaries");
    return [{ key: spec.key, label: spec.label, type: "person", groups, peopleOnly, details: supplied.get(spec.key) ?? [] }];
  });
  return { shared: specs.filter((spec) => spec.type !== "person" && spec.type !== "fee" && !taken.has(spec.key)), questions };
}
