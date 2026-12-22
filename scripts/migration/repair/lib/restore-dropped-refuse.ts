import { ValidationError } from "@/lib/errors";
import { assertAllowedInSection } from "@/server/forms/repeat/assert-allowed-in-section";
import { assertSectionsPaired } from "@/server/forms/repeat/assert-sections-paired";
import { findConditionOrderProblems } from "@/server/forms/rules/find-condition-order-problems";
import type { OrderQuestion } from "./restore-dropped-order-form";

// Which of the lost questions the builder's own checks would refuse in this order: a show/hide rule that reads a question
// that is not above it (a key renamed or removed since), or a move that breaks a repeating section. Returns id to reason.
// A question that fails is left out, and the rest are checked again, since another may read it.
export function restoreDroppedRefuse(ordered: readonly OrderQuestion[], survivors: readonly OrderQuestion[], lostIds: ReadonlySet<string>): Map<string, string> {
  const refused = new Map<string, string>();
  let rest = [...ordered];
  for (let again = true; again; ) {
    const problems = findConditionOrderProblems(rest.map((q, i) => ({ key: q.key, position: i + 1, condition: q.condition })));
    again = false;
    for (const q of rest) {
      if (lostIds.has(q.id) && Object.hasOwn(problems, q.key)) {
        refused.set(q.id, problems[q.key]);
        again = true;
      }
    }
    rest = rest.filter((q) => !refused.has(q.id));
  }
  try {
    const before = [...survivors].sort((a, b) => a.position - b.position);
    assertSectionsPaired(before, rest);
    assertAllowedInSection(before, rest);
  } catch (err) {
    if (!(err instanceof ValidationError)) throw err;
    for (const q of rest) if (lostIds.has(q.id)) refused.set(q.id, "Adding it would break a repeating section on this form.");
  }
  return refused;
}
