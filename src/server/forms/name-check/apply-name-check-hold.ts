import type { Ctx } from "@/lib/ctx/types";
import { holdForNameCheck } from "./hold-for-name-check";
import { keepNameChecks } from "./keep-name-checks";
import { loadKeptNameChecks } from "./load-kept-name-checks";

// The company name rule for a Continue, whose answers are already on the draft. Returns the question keys to hold the person on;
// none when nothing needs showing, and none when the draft cannot be read or marked (holding then would never end). Never throws.
export async function applyNameCheckHold(ctx: Ctx, input: { draftId: string } & Omit<Parameters<typeof holdForNameCheck>[1], "kept">): Promise<string[]> {
  try {
    const before = await loadKeptNameChecks(ctx, input.draftId);
    const { hold, kept } = await holdForNameCheck(ctx, { ...input, kept: before });
    if (JSON.stringify(kept) === JSON.stringify(before)) return hold;
    return (await keepNameChecks(ctx, input.draftId, kept)) ? hold : [];
  } catch {
    return [];
  }
}
