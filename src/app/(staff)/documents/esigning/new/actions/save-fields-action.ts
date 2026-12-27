"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { fieldsPayloadSchema } from "../_lib/wizard-schemas";
import { loadSignatureBlocks } from "../_data/load-signature-blocks";
import type { WizardSignatureBlock } from "../_lib/signature-block-fields";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";
import type { SendProblem } from "./send-problem";

// Replaces the placed fields of a draft, then checks the envelope so the page can show what is still missing.
export async function saveFieldsAction(input: unknown): Promise<ActionResult<{ problems: SendProblem[]; warnings: string[]; blocks: WizardSignatureBlock[] }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(fieldsPayloadSchema, input);
    await setEnvelopeFields(ctx, {
      envelopeId: parsed.envelopeId,
      seen: parsed.seen,
      fields: parsed.fields.map((field) => ({
        envelopeDocumentId: field.documentId,
        recipientId: field.signerId,
        page: field.page,
        x: field.x,
        y: field.y,
        width: field.width,
        height: field.height,
        type: field.kind,
        required: field.required,
        label: field.label,
        chosen: field.chosen,
      })),
    });
    const check = await validateEnvelopeForSend(ctx, { envelopeId: parsed.envelopeId });
    return { ok: true, problems: check.problems, warnings: check.warnings, blocks: await loadSignatureBlocks(ctx, parsed.envelopeId) };
  } catch (err) {
    return mapActionError(err);
  }
}
