import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { deleteResponse } from "./delete-response";
import { deleteResponsesSchema } from "./response-schemas";

// Deletes several responses, one at a time (each with its own transaction and audit entry). One failure does not stop the rest; each failure
// reports its own message, and an unexpected error is logged and shown as a plain line.
export async function deleteResponses(
  ctx: Ctx,
  input: unknown,
): Promise<{ deleted: number; failed: { id: string; message: string }[] }> {
  await requirePermission(ctx, "forms", "delete");
  const data = parseOrThrow(deleteResponsesSchema, input);
  let deleted = 0;
  const failed: { id: string; message: string }[] = [];
  for (const submissionId of data.submissionIds) {
    try {
      await deleteResponse(ctx, { formId: data.formId, submissionId, reason: data.reason });
      deleted += 1;
    } catch (err) {
      if (err instanceof AppError) {
        failed.push({ id: submissionId, message: err.message });
      } else {
        logUnexpectedError("Deleting a form response failed", err);
        failed.push({ id: submissionId, message: "The response could not be deleted." });
      }
    }
  }
  return { deleted, failed };
}
