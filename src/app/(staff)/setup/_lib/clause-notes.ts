import type { ChangedClauses } from "@/server/templates/versions/find-changed-clauses";

// What the history page says about the sections of the library a version was kept with: those worded differently now, and those that are gone.
export function clauseNotes({ changed, missing }: ChangedClauses, version: number): string[] {
  return [
    ...(changed.length > 0
      ? [(changed.length === 1 ? "A section of the library has" : "Sections of the library have") + " changed since version " + version + ": " + changed.join(", ") + ". Restoring doesn't change " + (changed.length === 1 ? "it" : "them") + " back."]
      : []),
    ...(missing.length > 0
      ? ["Version " + version + " uses " + (missing.length === 1 ? "a section of the library that is" : "sections of the library that are") + " no longer there: " + missing.join(", ") + ". Restoring it would leave a gap."]
      : []),
  ];
}
