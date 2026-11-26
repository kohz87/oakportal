"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Sends a draft request, for example one whose first send failed.
export async function sendDocumentRequestAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  try {
    const ctx = await requireCtx();
    await sendDocumentRequest(ctx, String(formData.get("requestId") ?? ""));
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
