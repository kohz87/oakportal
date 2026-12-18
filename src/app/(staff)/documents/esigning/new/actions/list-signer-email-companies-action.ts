"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { listSignerEmailCompanies } from "@/server/esigning/list-signer-email-companies";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// Which signers have an email their contact keeps for another company. Permissions are the service's.
export async function listSignerEmailCompaniesAction(input: unknown): Promise<ActionResult<{ companies: Record<string, string> }>> {
  try {
    return { ok: true, companies: await listSignerEmailCompanies(await requireCtx(), input) };
  } catch (err) {
    return mapActionError(err);
  }
}
