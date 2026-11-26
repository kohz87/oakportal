"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import { scoreActionError } from "@/lib/score/score-action-error";
import type { ScoreActionState } from "@/lib/score/score-action-state";
import { setManualChoice } from "@/server/home/set-manual-choice";

// "Do it myself": the Start here card shows the plain steps for this item from now on, for this person.
export async function doItMyselfAction(_previous: ScoreActionState, formData: FormData): Promise<ScoreActionState> {
  try {
    const ctx = await requireCtx();
    await setManualChoice(ctx, { itemKey: formData.get("itemKey") });
  } catch (err) {
    return scoreActionError(err);
  }
  revalidatePath("/");
  return { ok: true };
}
