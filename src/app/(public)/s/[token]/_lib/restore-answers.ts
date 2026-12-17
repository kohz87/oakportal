import { answersFromSaved } from "./answers-from-saved";
import { markOlderPictures } from "./mark-older-pictures";
import { savedChanges } from "./saved-changes";
import { savedRevision } from "./saved-revision";
import type { PictureFieldIds, SigningAnswers } from "./signing-model";

// Which answers the page starts with. A copy that says what this tab changed gives only those answers, laid over the server's
// draft, even when the draft is newer: what the signer typed here and could not save is not dropped, and they see the form
// before they finish. The count carries on from the higher revision. Any other copy is used whole when it is at least as new
// as the draft, and ignored when older. A copy with no revision (kept before progress was saved on the server) counts as
// revision 0. A missing picture in a copy with a revision was removed. A copy from before boxes were signed one at a time
// gets its picture applied to every box.
export function restoreAnswers(
  raw: string | null,
  server: SigningAnswers,
  serverRevision: number,
  pictureIds: PictureFieldIds = { signature: [], initials: [] },
): { answers: SigningAnswers; revision: number } {
  const revision = savedRevision(raw);
  const changed = serverRevision > 0 ? savedChanges(raw) : null;
  if (changed === null && revision < serverRevision) return { answers: server, revision: serverRevision };
  const base = revision > 0 ? { ...server, signature: "", initials: "" } : server;
  const copy = answersFromSaved(raw, base);
  if (changed === null) return { answers: markOlderPictures(copy, raw, changed, pictureIds), revision };
  const fields = { ...server.fields };
  for (const id of Object.keys(fields)) if (changed.includes("field-" + id)) fields[id] = copy.fields[id] ?? "";
  const signature = changed.includes("signature") ? copy.signature : server.signature;
  const initials = changed.includes("initials") ? copy.initials : server.initials;
  const merged = markOlderPictures({ fields, signature, initials }, raw, changed, pictureIds);
  return { answers: merged, revision: Math.max(revision, serverRevision) };
}
