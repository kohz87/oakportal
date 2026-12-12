"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { OutboundPerson } from "@/server/esigning/build-outbound-plan";
import { loadOutboundPlan } from "@/server/esigning/load-outbound-plan";
import { envelopeIdSchema } from "../_lib/wizard-schemas";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Who gets what, and when, for the review step. Read only.
export async function loadOutboundPlanAction(input: unknown): Promise<ActionResult<{ mailOff: boolean; senderMailed: boolean; linksOn: boolean; people: OutboundPerson[] }>> {
  try {
    const ctx = await requireCtx();
    const parsed = parseOrThrow(envelopeIdSchema, input);
    const plan = await loadOutboundPlan(ctx, { envelopeId: parsed.envelopeId });
    return { ok: true, ...plan };
  } catch (err) {
    return mapActionError(err);
  }
}
