import { z } from "zod";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { getScopedDb } from "@/lib/db/scoped";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { responseReference } from "@/server/forms/responses/response-reference";
import { checkReceiptToken } from "./check-receipt-token";
import type { ReceiptView } from "./receipt-view";

// The confirmation page's receipt for a token from the address bar, or null when there is no valid token or the response is gone. The response
// is read only to confirm it is live and whether it has a valid stored email; the address is never returned.
export async function loadReceiptView(input: {
  workspaceId: string;
  formId: string;
  publicId: string;
  token: string | null;
  showActions: boolean;
  nowMs: number;
}): Promise<ReceiptView | null> {
  if (input.token === null || input.token === "") return null;
  const checked = checkReceiptToken(input.token, input.formId, ["page"], input.nowMs);
  if (!checked) return null;
  const ctx = makeSystemCtx(input.workspaceId, "Form respondent", ["forms:read"]);
  const submission = await getScopedDb(ctx).formSubmission.findFirst({
    where: { id: checked.submissionId, formId: input.formId, deletedAt: null },
    select: { id: true, respondentEmail: true },
  });
  if (!submission) return null;
  const emailOk = z.email().safeParse((submission.respondentEmail ?? "").trim()).success;
  return {
    reference: responseReference(submission.id),
    downloadHref: input.showActions ? "/f/" + input.publicId + "/answers?t=" + encodeURIComponent(input.token) : null,
    canEmail: input.showActions && emailOk && publicBaseUrl() !== undefined,
    token: input.token,
  };
}
