"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { envelopeIdSchema } from "../_lib/wizard-schemas";
import { loadSignatureBlocks } from "../_data/load-signature-blocks";
import type { WizardSignatureBlock } from "../_lib/signature-block-fields";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import type { SendProblem } from "./send-problem";

// The problems that would stop the envelope being sent now, and the warnings that would not.
export async function validateEnvelopeAction(input: unknown): Promise<ActionResult<{ sendable: boolean; problems: SendProblem[]; warnings: string[]; blocks: WizardSignatureBlock[] }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(envelopeIdSchema, input);
    const check = await validateEnvelopeForSend(ctx, { envelopeId: parsed.envelopeId });
    return { ok: true, sendable: check.ok, problems: check.problems, warnings: check.warnings, blocks: await loadSignatureBlocks(ctx, parsed.envelopeId) };
  } catch (err) {
    return mapActionError(err);
  }
}
