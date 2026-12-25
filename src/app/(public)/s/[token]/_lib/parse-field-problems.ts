import type { FieldProblem, FieldProblemWhy } from "@/server/esigning/public/plan-field-values";

const REASONS = ["required", "long", "tick", "signature", "initials", "fit", "print"] as const satisfies readonly FieldProblemWhy[];
const PLACES = /^\d{1,3}(?:-\d{1,3}){0,9}$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
export const MAX_PROBLEMS = 50;

// Reads the f= values from the sign page's address: each is "<field id>.<reason>", and "print" may carry the places of the letters
// ("<field id>.print.3-5"). Anything else is dropped.
export function parseFieldProblems(raw: string | string[] | undefined): FieldProblem[] {
  if (raw === undefined) return [];
  const entries = typeof raw === "string" ? [raw] : raw;
  const seen = new Set<string>();
  const problems: FieldProblem[] = [];
  for (const entry of entries) {
    const dot = entry.indexOf(".");
    if (dot < 0) continue;
    const fieldId = entry.slice(0, dot);
    const [why, places, ...rest] = entry.slice(dot + 1).split(".");
    if (rest.length > 0 || (places !== undefined && (why !== "print" || !PLACES.test(places)))) continue;
    if (!ID.test(fieldId) || seen.has(fieldId)) continue;
    const reason = REASONS.find((r) => r === why);
    if (!reason) continue;
    seen.add(fieldId);
    problems.push(places === undefined ? { fieldId, why: reason } : { fieldId, why: reason, at: places.split("-").map(Number) });
    if (problems.length >= MAX_PROBLEMS) break;
  }
  return problems;
}
