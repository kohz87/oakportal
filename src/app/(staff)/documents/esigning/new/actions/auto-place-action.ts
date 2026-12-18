"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { suggestSignatureFields } from "@/server/esigning/suggest-signature-fields";
import { loadEnvelopeView } from "../_data/load-envelope-view";
import { toWizardFields } from "../_lib/to-wizard-fields";
import { envelopeIdSchema } from "../_lib/wizard-schemas";
import type { WizardField } from "../_lib/wizard-types";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Places signature and date fields (by AI when a connector is set up, else the standard placement), then returns the fields as
// saved and the line that says what happened.
export async function autoPlaceAction(input: unknown): Promise<ActionResult<{ fields: WizardField[]; notice: string }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(envelopeIdSchema, input);
    const { notice } = await suggestSignatureFields(ctx, { envelopeId: parsed.envelopeId });
    const view = await loadEnvelopeView(ctx, parsed.envelopeId);
    return { ok: true, fields: toWizardFields(view.fields), notice };
  } catch (err) {
    return mapActionError(err);
  }
}
