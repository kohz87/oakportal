import type { ScreeningCheck, ScreeningRun, StoredFile } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import type { SentrowebReading } from "../sentroweb/read-sentroweb-answer";
import { fileReport } from "./file-report";
import { holdRun, type HeldRun } from "./hold-run";
import { updateCompanyScreening } from "./update-company-screening";

export interface ResultToSave {
  run: HeldRun & Pick<ScreeningRun, "companyId" | "requestedById">;
  check: Pick<ScreeningCheck, "id" | "name">;
  reading: SentrowebReading;
  credits: number;
  file: StoredFile | null;
}

// Saves what one search found, all or nothing: the check, the credits, the report as a document, and the result of the contact or of the company. A clear result without its report is saved as no result.
export async function saveResult(ctx: Ctx, { run, check, reading, credits, file }: ResultToSave): Promise<void> {
  const { status, errorCode } = reading.status === "CLEAR" && !file ? { status: "ERROR" as const, errorCode: "EVIDENCE_MISSING" as const } : reading;
  const now = new Date();
  await getScopedDb(ctx).$transaction(async (tx) => {
    await holdRun(tx, run, credits);
    // Read again: the contact may have been merged into another one meanwhile.
    const { companyId, contactId } = await tx.screeningCheck.findFirstOrThrow({ where: { id: check.id }, select: { companyId: true, contactId: true } });
    const documentId = file ? await fileReport(tx, ctx, file, { companyId: run.companyId, contactId, requestedById: run.requestedById }) : null;
    let screeningId: string | null = null;
    if (contactId && status !== "ERROR") {
      const made = await tx.contactScreening.create({
        data: { workspaceId: ctx.workspaceId, contactId, outcome: status, checkedOn: new Date(singaporeDayKey(now)), createdById: run.requestedById },
        select: { id: true },
      });
      screeningId = made.id;
    }
    await tx.screeningCheck.update({ where: { id: check.id }, data: { status, errorCode, matchCount: reading.matchCount, matches: reading.matches, documentId, screeningId, checkedAt: now } });
    if (companyId) await updateCompanyScreening(tx, companyId);
    await writeAudit(tx, ctx, {
      action: "SCREENING_CHECKED",
      resource: companyId ? "companies" : "contacts",
      resourceId: (companyId ?? contactId)!,
      summary: "Checked " + check.name + " in Sentroweb: " + (status === "CLEAR" ? "clear" : status === "ERROR" ? "no result" : reading.matchCount + (reading.matchCount === 1 ? " possible match" : " possible matches")),
      after: { runId: run.id, checkId: check.id, status, errorCode, matchCount: reading.matchCount, documentId },
    });
  }, { timeout: 30_000, maxWait: 10_000 });
}
