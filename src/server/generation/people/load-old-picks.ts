import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { partOldPicks, type PickedLists } from "@/lib/templates/party/part-old-picks";
import { pickRecordKey } from "@/lib/templates/party/pick-record-key";
import { loadPartyRows } from "./load-party-rows";

// The picks of one company kept before each record had a key of its own (partOldPicks), as they are kept now. As they are when the company is gone or may not be read: whoever opens them is told so elsewhere.
export async function loadOldPicks(ctx: Ctx, companyId: string, lists: PickedLists): Promise<PickedLists> {
  if (!Object.values(lists.people).flat().some((pick) => /^(officer|shareholder):/.test(pickRecordKey(pick)))) return lists;
  try {
    return partOldPicks((await loadPartyRows(ctx, companyId)).rows, lists);
  } catch (err) {
    if (err instanceof NotFoundError || err instanceof PermissionError) return lists;
    throw err;
  }
}
