"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { confirmSigners } from "@/server/esigning/confirm-signers";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// "The signers are right" on step 2. Rights, checks and history are the service's.
export async function confirmSignersAction(input: { envelopeId: string }): Promise<ActionResult> {
  try {
    await confirmSigners(await requireCtx(), input);
    return { ok: true };
  } catch (err) {
    return mapActionError(err);
  }
}
