"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { placeWaitingFields } from "@/server/esigning/place-waiting-fields";
import { loadEnvelopeView } from "../_data/load-envelope-view";
import { toWizardFields } from "../_lib/to-wizard-fields";
import { envelopeIdSchema } from "../_lib/wizard-schemas";
import type { WizardField } from "../_lib/wizard-types";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Places the fields of an envelope that waited for its signers (once: placeWaitingFields), then returns the fields as saved and the line that says what happened; null when there was nothing to do.
export async function placeWaitingFieldsAction(input: unknown): Promise<ActionResult<{ fields: WizardField[]; notice: string | null }>> {
  try {
    const ctx = await requireCtx();
    const { envelopeId } = parseOrThrow(envelopeIdSchema, input);
    const placed = await placeWaitingFields(ctx, { envelopeId });
    const view = await loadEnvelopeView(ctx, envelopeId);
    return { ok: true, fields: toWizardFields(view.fields), notice: placed?.notice ?? null };
  } catch (err) {
    return mapActionError(err);
  }
}
