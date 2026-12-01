import { writeAudit } from "@/lib/audit/write-audit";
import { codeInSentence } from "@/lib/labels/code-in-sentence";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { setCompanyStageSchema } from "./schemas";
import { auditJson } from "./audit-json";
import { toPlain } from "./to-plain";

const MOVED_ON = "This company's stage was changed by someone else. Refresh and try again.";

// Moves a live company to another stage (PROSPECT, ONBOARDING, ACTIVE, DORMANT, CEASED). Same stage is a no-op.
// With expectedStage the write only matches while the company is still in that stage; otherwise it is refused (Conflict).
export async function setCompanyStage(ctx: Ctx, input: unknown) {
  const { companyId, stage, expectedStage } = parseOrThrow(setCompanyStageSchema, input);
  await requirePermission(ctx, "companies", "update");
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.company.findFirst({ where: { id: companyId, deletedAt: null } });
    if (!before) throw new NotFoundError("Company not found.");
    if (before.stage === stage) return toPlain(before);
    if (expectedStage && before.stage !== expectedStage) throw new ConflictError(MOVED_ON);
    const moved = await tx.company.updateMany({
      where: { id: companyId, deletedAt: null, ...(expectedStage ? { stage: expectedStage } : {}) },
      data: { stage },
    });
    if (moved.count !== 1) throw new ConflictError(MOVED_ON);
    const after = await tx.company.findFirstOrThrow({ where: { id: companyId } });
    await writeAudit(tx, ctx, {
      action: "COMPANY_STAGE_CHANGED",
      resource: "companies",
      resourceId: companyId,
      summary: "Stage of " + after.name + " changed from " + codeInSentence(before.stage) + " to " + codeInSentence(after.stage),
      before: auditJson({ stage: before.stage }),
      after: auditJson({ stage: after.stage }),
    });
    return toPlain(after);
  });
}
