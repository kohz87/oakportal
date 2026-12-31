import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { mayRecordScreening } from "@/server/contacts/screening/may-record-screening";
import { updateCompanyScreening } from "./run/update-company-screening";
import { decideCompanyScreeningSchema } from "./screening-run-schemas";

// Records what an Admin found about a possible match of the company itself: another company, or really this one. Once only, as for a contact.
export async function decideCompanyScreening(ctx: Ctx, input: unknown): Promise<{ companyId: string }> {
  if (!(await mayRecordScreening(ctx))) throw new PermissionError("Only an Admin can decide on a possible match.");
  const { checkId, decision, note } = parseOrThrow(decideCompanyScreeningSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const check = await tx.screeningCheck.findFirst({ where: { id: checkId, status: "POSSIBLE_MATCH", company: { deletedAt: null } }, select: { companyId: true, name: true } });
    if (!check?.companyId) throw new NotFoundError("Screening result not found.");
    const { count } = await tx.screeningCheck.updateMany({ where: { id: checkId, decision: null }, data: { decision, decisionNote: note, decidedAt: new Date(), decidedById: ctx.userId } });
    if (count === 0) throw new ConflictError("Somebody has already decided on this possible match. Reload the page to see it.");
    await updateCompanyScreening(tx, check.companyId);
    await writeAudit(tx, ctx, {
      action: "COMPANY_SCREENING_DECIDED",
      resource: "companies",
      resourceId: check.companyId,
      summary: (decision === "RULED_OUT" ? "Ruled out" : "Confirmed") + " a possible screening match for " + check.name,
      after: { checkId, decision },
    });
    return { companyId: check.companyId };
  });
}
