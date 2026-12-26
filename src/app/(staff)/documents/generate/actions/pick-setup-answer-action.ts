"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import type { PersonOrigin } from "@/lib/templates/company-answers/company-answer-types";
import type { PickedValue } from "@/server/generation/live/picked-answer";
import { pickSetupAnswer } from "@/server/generation/setup/pick-setup-answer";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import type { SetupDocumentRef } from "../_lib/setup-input";

// The values a picked person or fee gives the documents of a batch that is not made yet. Saves nothing.
export async function pickSetupAnswerAction(input: SetupDocumentRef & { key: string; answer: { person: string; origin?: PersonOrigin } | { fee: string } }): Promise<ActionResult<{ values: Record<string, PickedValue> }>> {
  try {
    return { ok: true, values: await pickSetupAnswer(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
