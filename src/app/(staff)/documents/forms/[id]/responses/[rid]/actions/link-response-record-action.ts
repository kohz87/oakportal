"use server";

import { revalidatePath } from "next/cache";
import { requireCtx } from "@/lib/auth/require-ctx";
import type { ActionResult } from "@/app/(staff)/_shared/action-result";
import { mapActionError } from "@/app/(staff)/_shared/map-action-error";
import { revalidateForms } from "@/app/(staff)/documents/forms/_lib/revalidate-forms";
import { linkResponseRecord } from "@/server/forms/responses/link-response-record";

// Links one response to a company or a contact (id null removes that link). Revalidates the response and the form's list.
export async function linkResponseRecordAction(
  formId: string,
  submissionId: string,
  kind: "company" | "contact",
  id: string | null,
): Promise<ActionResult<{ changed: boolean; intakeLinked: boolean; intakeSkipped: boolean }>> {
  try {
    const ctx = await requireCtx();
    const links = kind === "company" ? { companyId: id } : { contactId: id };
    const result = await linkResponseRecord(ctx, { submissionId, ...links });
    revalidateForms(formId);
    revalidatePath("/documents/intake");
    revalidatePath("/documents/forms/" + formId + "/responses/" + submissionId);
    return { ok: true, ...result };
  } catch (err) {
    return mapActionError(err);
  }
}
