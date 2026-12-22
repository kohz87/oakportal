import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";

// True when two conditions always decide the same, because they are the same test (or there is none).
export function sameCondition(a: OakDocCondition | null, b: OakDocCondition | null): boolean {
  if (!a || !b) return a === b;
  return a.field === b.field && a.operator === b.operator && (a.operator === "truthy" || (a.value ?? "") === (b.value ?? ""));
}
