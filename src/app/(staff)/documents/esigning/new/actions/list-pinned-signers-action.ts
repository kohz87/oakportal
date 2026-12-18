"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { listPinnedSigners } from "@/server/esigning/list-pinned-signers";
import type { SignerSource } from "../_lib/signer-source-types";
import type { ActionResult } from "../../../../_shared/action-result";
import { mapActionError } from "../../../../_shared/map-action-error";

// The people pinned as quick signers, shaped as the signer picker's people. Permissions are the service's.
export async function listPinnedSignersAction(companyId: string | null = null): Promise<ActionResult<{ pinned: SignerSource[] }>> {
  try {
    const rows = await listPinnedSigners(await requireCtx(), { companyId });
    const pinned = rows.map((row) => ({
      key: "pinned-" + row.contactId,
      name: row.name,
      role: "Signer",
      email: row.email,
      address: row.address,
      contactId: row.contactId,
      officerId: null,
    }));
    return { ok: true, pinned };
  } catch (err) {
    return mapActionError(err);
  }
}
