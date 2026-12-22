import { ValidationError } from "@/lib/errors";
import { nameSignatures } from "@/lib/templates/signatures/name-signatures";
import { sectionedDocSchema } from "@/lib/templates/sections/sectioned-doc-schema";
import { changeLiveText } from "./change-live-text";
import { findLiveChangeProblem } from "./find-live-change-problem";
import { findLiveDocProblem } from "./find-live-doc-problem";
import type { LiveDocument } from "./live-document";
import { liveStateSchema } from "./live-state-schema";

// The text and values of a live document as sent or stored, checked. With before (the stored document an edit started from) it must also be
// something the editor can have made of it. A document stored before signature blocks had ids gets them here. Throws in words a person can act on.
export function checkLiveJson(input: { contentJson: unknown; liveState: unknown }, before?: LiveDocument): LiveDocument {
  const doc = sectionedDocSchema.safeParse(input.contentJson);
  const state = liveStateSchema.safeParse(input.liveState);
  const issue = doc.error?.issues[0] ?? state.error?.issues[0];
  if (!doc.success || !state.success) throw new ValidationError(issue?.message ?? "This document is not valid.");
  const live = changeLiveText({ doc: doc.data, state: state.data }, (holder) => (holder.content ? { ...holder, content: nameSignatures(holder.content) } : holder));
  const problem = findLiveDocProblem(live) ?? (before ? findLiveChangeProblem(before, live) : null);
  if (problem) throw new ValidationError(problem);
  return live;
}
