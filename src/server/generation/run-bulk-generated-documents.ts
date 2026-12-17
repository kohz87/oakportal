// Runs one bulk action (finalise, archive, unarchive or delete) over several documents, one at a time. Each document gets its own outcome:
// done, skipped (its status makes the action pointless) or refused (the service said no). One failure does not stop the others.
import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "@/server/vault/assert-person-write";
import { archiveGeneratedDocument } from "./archive-generated-document";
import { bulkSkipReason } from "./bulk-skip-reason";
import { deleteGeneratedDocument } from "./delete-generated-document";
import { finaliseGeneratedDocument } from "./finalise-generated-document";
import { loadDeleteBlockers, type DeleteBlocker } from "./load-delete-blockers";
import { unarchiveGeneratedDocument } from "./unarchive-generated-document";

export interface BulkOutcome {
  id: string;
  title: string;
  outcome: "done" | "skipped" | "refused";
  reason: string | null;
  /** The record that stops the action, when there is one to open. */
  link: DeleteBlocker["link"];
}

export const bulkGeneratedSchema = z
  .object({
    action: z.enum(["finalise", "archive", "unarchive", "delete"]),
    documentIds: z.array(z.string().trim().min(1).max(64)).min(1, "Choose at least one document.").max(200, "Choose at most 200 documents at once."),
    reason: z.string().trim().max(300).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.action === "delete" && (value.reason ?? "").length < 3) {
      ctx.addIssue({ code: "custom", path: ["reason"], message: "Give a reason for deleting (at least 3 characters)." });
    }
  });

const UNKNOWN_TITLE = "Unknown document";

export async function runBulkGeneratedDocuments(ctx: Ctx, input: unknown): Promise<BulkOutcome[]> {
  const parsed = parseOrThrow(bulkGeneratedSchema, input);
  await requirePermission(ctx, "generation", parsed.action === "delete" ? "delete" : "update");
  assertPersonWrite(ctx);
  const ids = [...new Set(parsed.documentIds)];
  const docs = await getScopedDb(ctx).generatedDocument.findMany({
    where: { id: { in: ids }, deletedAt: null },
    select: { id: true, title: true, status: true },
  });
  const byId = new Map(docs.map((doc) => [doc.id, doc]));
  const blockers: Map<string, DeleteBlocker> = parsed.action === "delete" ? await loadDeleteBlockers(ctx, ids) : new Map();
  const outcomes: BulkOutcome[] = [];
  for (const id of ids) {
    const doc = byId.get(id);
    if (!doc) {
      outcomes.push({ id, title: UNKNOWN_TITLE, outcome: "refused", reason: "Document not found.", link: null });
      continue;
    }
    const skip = bulkSkipReason(parsed.action, doc.status);
    if (skip) {
      outcomes.push({ id, title: doc.title, outcome: "skipped", reason: skip, link: null });
      continue;
    }
    const blocker = blockers.get(id);
    if (blocker) {
      outcomes.push({ id, title: doc.title, outcome: "refused", reason: blocker.reason, link: blocker.link });
      continue;
    }
    try {
      if (parsed.action === "finalise") await finaliseGeneratedDocument(ctx, { documentId: id });
      else if (parsed.action === "archive") await archiveGeneratedDocument(ctx, { documentId: id });
      else if (parsed.action === "unarchive") await unarchiveGeneratedDocument(ctx, { documentId: id });
      else await deleteGeneratedDocument(ctx, { documentId: id, reason: parsed.reason ?? "" });
      outcomes.push({ id, title: doc.title, outcome: "done", reason: null, link: null });
    } catch (err) {
      // Refusals (conflict, validation, not found, permission) carry their own sentence for the person.
      if (err instanceof AppError) outcomes.push({ id, title: doc.title, outcome: "refused", reason: err.message, link: null });
      else {
        logUnexpectedError("Bulk " + parsed.action + " of a generated document failed", err);
        outcomes.push({ id, title: doc.title, outcome: "refused", reason: "Something went wrong. Try again.", link: null });
      }
    }
  }
  return outcomes;
}
