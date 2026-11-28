"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { resendFailedRecipients } from "@/server/requests/resend-failed-recipients";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Sends a partly sent request again, only to the recipients who were never emailed.
export async function resendFailedRecipientsAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  try {
    const ctx = await requireCtx();
    await resendFailedRecipients(ctx, String(formData.get("requestId") ?? ""));
  } catch (err) {
    revalidateCompany(companyId);
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
