import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { collectIdNumberStrings } from "@/lib/crypto/id-number/collect-id-number-strings";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { revealResponseIdNumbersSchema } from "./schemas";

export interface RevealedAnswer {
  label: string;
  values: string[];
}

// The ID numbers kept as imported in one response's answers, unmasked, one entry per question. It needs the same permission as
// revealing a contact's ID number (contacts update) and forms read, only a signed-in person may ask, and every reveal writes a VIEW
// audit entry in the same transaction (the entry names the response, how many answers were shown and the reason given, never a number).
// The input must carry a reason of 5 to 200 characters.
export async function revealResponseIdNumbers(ctx: Ctx, input: unknown): Promise<RevealedAnswer[]> {
  const data = parseOrThrow(revealResponseIdNumbersSchema, input);
  if (ctx.actor !== "person") throw new PermissionError("Only a signed-in person can reveal ID numbers.");
  await requirePermission(ctx, "contacts", "update");
  await requirePermission(ctx, "forms", "read");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const submission = await tx.formSubmission.findFirst({
      where: { id: data.submissionId, formId: data.formId, deletedAt: null },
      select: { id: true, answers: true },
    });
    if (!submission) throw new NotFoundError("Response not found");
    const fields = await tx.formField.findMany({ where: { formId: data.formId }, orderBy: { position: "asc" }, select: { key: true, label: true } });
    const answers = submission.answers && typeof submission.answers === "object" && !Array.isArray(submission.answers) ? (submission.answers as Record<string, unknown>) : {};
    const shown: RevealedAnswer[] = [];
    for (const field of fields) {
      const values = collectIdNumberStrings(answers[field.key]);
      if (values.length > 0) shown.push({ label: field.label ?? field.key, values });
    }
    // The reason is free text and may hold an ID number, so it is stored masked.
    const reasonText = maskIdText(data.reason);
    await writeAudit(tx, ctx, {
      action: "VIEW",
      resource: "forms",
      resourceId: submission.id,
      summary: "ID numbers in a form response revealed. Reason: " + reasonText,
      after: { answers: shown.length, reason: reasonText },
    });
    return shown;
  });
}
