"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { loadEnvelopeView } from "../_data/load-envelope-view";
import { toWizardFields } from "../_lib/to-wizard-fields";
import { envelopeIdSchema } from "../_lib/wizard-schemas";
import type { WizardField } from "../_lib/wizard-types";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Places a signature and date block for each signer in each document, then returns the fields as saved.
export async function autoPlaceAction(input: unknown): Promise<ActionResult<{ fields: WizardField[] }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(envelopeIdSchema, input);
    await autoPlaceSignatureFields(ctx, { envelopeId: parsed.envelopeId });
    const view = await loadEnvelopeView(ctx, parsed.envelopeId);
    return { ok: true, fields: toWizardFields(view.fields) };
  } catch (err) {
    return mapActionError(err);
  }
}
