import { ConflictError } from "@/lib/errors";

// Refuses a change to a template or section when it has moved on from the version the page showed. A caller that has no page (a test, the
// seed) sends no version and skips the check; every server action must send one.
export function requireVersionUnchanged(seenVersion: number | undefined, current: number, noun: "template" | "section" | "scope of work"): void {
  if (seenVersion === undefined || seenVersion === current) return;
  throw new ConflictError("This " + noun + " was changed by someone else. Reload it and edit again.");
}
