"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import type { ActionResult } from "../../../_shared/action-result";
import { mapActionError } from "../../../_shared/map-action-error";
import { revalidateCompany } from "./revalidate-company";

// Creates a document request for the company and sends it straight away, as the request dialog does.
export async function createDocumentRequestAction(_previous: unknown, formData: FormData): Promise<ActionResult> {
  const companyId = String(formData.get("companyId") ?? "").trim();
  try {
    const ctx = await requireCtx();
    const otherItem = String(formData.get("otherItem") ?? "").trim();
    const items = formData.getAll("item").map(String);
    const created = await createDocumentRequest(ctx, {
      companyId,
      message: String(formData.get("message") ?? ""),
      dueDate: String(formData.get("dueDate") ?? "") || null,
      reminderIntervalDays: Number(formData.get("reminderIntervalDays") ?? 3),
      recipientContactIds: formData.getAll("contactId").map(String),
      items: otherItem ? [...items, otherItem] : items,
    });
    await sendDocumentRequest(ctx, created.id);
  } catch (err) {
    return mapActionError(err);
  }
  revalidateCompany(companyId);
  return { ok: true };
}
