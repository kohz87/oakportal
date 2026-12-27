import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { AppError, NotFoundError } from "@/lib/errors";
import { getScopedDb } from "@/lib/db/scoped";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { BulkOutcome } from "../run-bulk-generated-documents";
import { deleteWizardDraft } from "./delete-wizard-draft";

const idsSchema = z.array(z.string().trim().min(1).max(64)).min(1, "Choose at least one draft.").max(200, "Choose at most 200 drafts at once.");

// Discards several of the person's own drafts, one at a time, and says what happened to each. One failure does not stop the others.
export async function discardWizardDrafts(ctx: Ctx, input: unknown): Promise<BulkOutcome[]> {
  const ids = [...new Set(parseOrThrow(idsSchema, input))];
  await requirePermission(ctx, "generation", "create");
  const own = await getScopedDb(ctx).generationWizardDraft.findMany({ where: { id: { in: ids }, userId: ctx.userId ?? "" }, select: { id: true, title: true } });
  const titles = new Map(own.map((row) => [row.id, row.title]));
  const outcomes: BulkOutcome[] = [];
  for (const id of ids) {
    const said = { id, title: titles.get(id) ?? "Unknown draft", link: null };
    try {
      await deleteWizardDraft(ctx, id);
      outcomes.push({ ...said, outcome: "done", reason: null });
    } catch (err) {
      if (err instanceof NotFoundError) outcomes.push({ ...said, outcome: "skipped", reason: "already gone" });
      else if (err instanceof AppError) outcomes.push({ ...said, outcome: "refused", reason: err.message });
      else {
        logUnexpectedError("Discarding a generation draft failed", err);
        outcomes.push({ ...said, outcome: "refused", reason: "Something went wrong. Try again." });
      }
    }
  }
  return outcomes;
}
