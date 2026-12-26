import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { stepTemplateId } from "@/server/templates/switch/step-template-id";

// Looks again, inside the transaction that turns an automation on and after its row is written, whether the templates of its document steps are still there: a move to the recycle bin holds that
// row, so of the two the later one sees the earlier.
export async function assertStepTemplatesLive(tx: Pick<ScopedTx, "documentTemplate">, steps: readonly { actionType: string; config: unknown }[]): Promise<void> {
  const ids = [...new Set(steps.flatMap((step) => (step.actionType === "PREPARE_DOCUMENT" ? (stepTemplateId(step.config) ?? []) : [])))];
  if (ids.length === 0) return;
  if ((await tx.documentTemplate.count({ where: { id: { in: ids }, deletedAt: null } })) < ids.length) throw new ConflictError("The template of the document step is in the recycle bin now. Choose another in the step.");
}
