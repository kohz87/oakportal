import { ownValue } from "@/lib/own-value";
import type { DocumentAt } from "./document-at";
import type { DocumentView } from "./document-view";
import { documentTrace } from "./document-trace";
import { isMovedSince } from "./is-moved-since";
import type { OpenedDocument } from "./setup-types";
import type { WizardState } from "./wizard-types";

// What the person saw of a document, by what its saved draft remembers of it (documentTrace), and not by a screen. Null when it remembers nothing.
export function savedView(seen: WizardState["seen"], at: DocumentAt, one: OpenedDocument): DocumentView | null {
  const trace = ownValue(ownValue(seen, at.companyId), at.templateId);
  return trace === undefined ? null : { view: isMovedSince(trace, documentTrace(one)) ? "moved" : "seen", what: [] };
}
