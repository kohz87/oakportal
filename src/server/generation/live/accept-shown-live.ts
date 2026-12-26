import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { alignLive } from "@/lib/live-doc/align-live";
import { checkLiveJson } from "@/lib/live-doc/check-live-json";
import { livePlaceholderData } from "@/lib/live-doc/live-placeholder-data";
import { joinNames } from "@/lib/labels/join-names";
import { checkEditedLive } from "./check-edited-live";
import type { MadeLive } from "./make-live-item";
import { withRemovedPeople } from "./with-removed-people";

export const MAX_LIVE_JSON = 4_000_000;

// The document as its page showed it, taken only as an edit of the one made here from the same answers: whatever stands in the page without
// anybody having typed it must read as the server reads it now, or nothing is made and the person is told what moved. From there on the rules of saving a draft hold
// (checkEditedLive).
export async function acceptShownLive(ctx: Ctx, input: { made: MadeLive; shown: string; companyId: string }): Promise<MadeLive> {
  if (ctx.actor !== "person") throw new PermissionError("Only a person can write in a document.");
  if (input.shown.length > MAX_LIVE_JSON) throw new ValidationError("This document is too long to save.");
  const { typedIds: known } = input.made;
  let json: { doc?: unknown; state?: unknown };
  try {
    json = (JSON.parse(input.shown) ?? {}) as typeof json;
  } catch {
    throw new ValidationError("This document is not valid.");
  }
  const checked = checkLiveJson({ contentJson: json.doc, liveState: json.state });
  const before = await withRemovedPeople(ctx, { made: input.made.live, shown: checked, companyId: input.companyId });
  const { live, changed } = alignLive(before, checked, known);
  if (changed.length > 0) throw new ValidationError("Something changed after this page was opened: " + joinNames(changed.slice(0, 5)) + ". Read the document again and check it before it is made.");
  const { live: after, typedIds } = await checkEditedLive(ctx, { before, checked: live, companyId: input.companyId, known, newId });
  return { ...input.made, live: after, typedIds, data: livePlaceholderData(input.made.data, after.state) };
}
