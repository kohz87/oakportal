import type { DocumentState } from "./document-state";
import { stillOpenText } from "./still-open-text";

/** said: how a company's documents stand, in words. mark: open while something is known to be left. */
export type CompanyStanding = { said: string | null; mark: "open" | "done" | "none" };

// How all documents of one company stand together, for the list of the companies: the words and numbers of the overview and the bar (stillOpenText). Of documents only read, or not opened yet, nothing is known to be left.
export function companyStanding(states: readonly DocumentState[]): CompanyStanding {
  const open = stillOpenText(states);
  if (open === null) return { said: "✓ Complete", mark: "done" };
  return { said: open, mark: states.some(({ kind }) => kind !== "done" && kind !== "new" && kind !== "reading") ? "open" : "none" };
}
