import { cannotBeMade } from "./cannot-be-made";
import type { DocumentAt } from "./document-at";
import { documentToDo } from "./document-to-do";
import type { DocumentView } from "./document-view";
import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

/** reading: not known yet. failed: it could not be read. stopped: nothing filled in here completes it. lost: what was written in it does not fit its text any more. todo: count things to fill in. changed: complete, and somebody else changed something in it since it was looked at. new: complete, and nobody looked at it. done: complete. */
export type DocumentState = { kind: "reading" | "failed" | "stopped" | "lost" | "todo" | "changed" | "new" | "done"; word: string; count: number };

export interface DocumentStateOf {
  state: Pick<WizardState, "own" | "masterValues">;
  company: OpenedCompany | undefined;
  at: DocumentAt;
  /** What the person saw of it. */
  view: DocumentView["view"];
  /** It is on the screen now. */
  isShown?: boolean;
  /** Its company could not be read. */
  hasFailed?: boolean;
}

// How one document of the batch stands, in a word: the one answer behind its tab, its cell in the overview, and the check at the choice of companies, so that they never disagree.
export function documentState({ state, company, at, view, isShown = false, hasFailed = false }: DocumentStateOf): DocumentState {
  const toDo = documentToDo(state, company, at);
  if (company && cannotBeMade(company, at.templateId)) return { kind: "stopped", word: "Cannot be made yet", count: 0 };
  if (company?.documents.some((one) => one.templateId === at.templateId && one.lost)) return { kind: "lost", word: "Look at your wording", count: 0 };
  if (toDo === null) return hasFailed ? { kind: "failed", word: "Could not be read", count: 0 } : { kind: "reading", word: "Checking…", count: 0 };
  if (toDo > 0) return { kind: "todo", word: toDo + " to fill in", count: toDo };
  if (view === "moved" && !isShown) return { kind: "changed", word: "Changed since you looked", count: 0 };
  return view === "new" && !isShown ? { kind: "new", word: "Not opened yet", count: 0 } : { kind: "done", word: "Complete", count: 0 };
}
