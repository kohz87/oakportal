"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { pickLiveAnswer } from "@/server/generation/live/pick-live-answer";
import type { PickedValue } from "@/server/generation/live/picked-answer";
import type { PersonOrigin } from "@/lib/templates/company-answers/company-answer-types";
import type { ActionResult } from "../../../../../_shared/action-result";
import { mapActionError } from "../../../../../_shared/map-action-error";

// The values a picked person or fee gives this document. Saves nothing.
export async function pickLiveAnswerAction(input: { documentId: string; key: string; answer: { person: string; origin?: PersonOrigin } | { fee: string } }): Promise<ActionResult<{ values: Record<string, PickedValue> }>> {
  try {
    return { ok: true, values: await pickLiveAnswer(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
