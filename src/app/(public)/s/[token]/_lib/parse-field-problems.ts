import type { FieldProblem, FieldProblemWhy } from "@/server/esigning/public/plan-field-values";

const REASONS = ["required", "long", "tick", "signature", "initials", "fit"] as const satisfies readonly FieldProblemWhy[];
const ID = /^[A-Za-z0-9_-]{1,64}$/;
export const MAX_PROBLEMS = 50;

// Reads the f= values from the sign page's address: each is "<field id>.<reason>". Anything else is dropped.
export function parseFieldProblems(raw: string | string[] | undefined): FieldProblem[] {
  if (raw === undefined) return [];
  const entries = typeof raw === "string" ? [raw] : raw;
  const seen = new Set<string>();
  const problems: FieldProblem[] = [];
  for (const entry of entries) {
    const dot = entry.indexOf(".");
    if (dot < 0) continue;
    const fieldId = entry.slice(0, dot);
    const why = entry.slice(dot + 1);
    if (!ID.test(fieldId) || seen.has(fieldId)) continue;
    const reason = REASONS.find((r) => r === why);
    if (!reason) continue;
    seen.add(fieldId);
    problems.push({ fieldId, why: reason });
    if (problems.length >= MAX_PROBLEMS) break;
  }
  return problems;
}
