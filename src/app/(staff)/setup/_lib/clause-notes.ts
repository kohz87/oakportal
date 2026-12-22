import type { ChangedClauses } from "@/server/templates/versions/find-changed-clauses";

// What the history page says about the standard clauses a version was kept with: those worded differently now, and those that are gone.
export function clauseNotes({ changed, missing }: ChangedClauses, version: number): string[] {
  return [
    ...(changed.length > 0
      ? [(changed.length === 1 ? "A standard clause has" : "Standard clauses have") + " changed since version " + version + ": " + changed.join(", ") + ". Restoring doesn't change " + (changed.length === 1 ? "it" : "them") + " back."]
      : []),
    ...(missing.length > 0
      ? ["Version " + version + " uses " + (missing.length === 1 ? "a standard clause that is" : "standard clauses that are") + " no longer there: " + missing.join(", ") + ". Restoring it would leave a gap."]
      : []),
  ];
}
