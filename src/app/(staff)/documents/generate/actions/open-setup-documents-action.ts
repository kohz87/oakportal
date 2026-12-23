"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { openSetupDocuments, type OpenedSetup } from "@/server/generation/setup/open-setup-documents";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import type { SetupInput } from "../_lib/setup-input";

// The documents one company of the batch would get, as the answers are now. Makes and saves nothing.
export async function openSetupDocumentsAction(input: SetupInput): Promise<ActionResult<{ opened: OpenedSetup }>> {
  try {
    return { ok: true, opened: await openSetupDocuments(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
