"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { markItemReceived } from "@/server/requests/mark-item-received";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Staff mark one checklist item received, without a file.
export async function markItemReceivedAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  try {
    const ctx = await requireCtx();
    await markItemReceived(ctx, String(formData.get("itemId") ?? ""));
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
