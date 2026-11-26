"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { envelopeIdSchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import type { SendProblem } from "./send-problem";

// The problems that would stop the envelope being sent now.
export async function validateEnvelopeAction(input: unknown): Promise<ActionResult<{ sendable: boolean; problems: SendProblem[] }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(envelopeIdSchema, input);
    const check = await validateEnvelopeForSend(ctx, { envelopeId: parsed.envelopeId });
    return { ok: true, sendable: check.ok, problems: check.problems };
  } catch (err) {
    return mapActionError(err);
  }
}
