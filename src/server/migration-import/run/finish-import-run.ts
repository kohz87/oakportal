import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { writeAudit } from "@/lib/audit/write-audit";
import type { OakcloudImportReport } from "../report/import-report-type";
import { IMPORT_AUDIT } from "../audit/import-audit-actions";
import type { OakcloudImportRow } from "../record/import-record-types";
import { updateImportRecord } from "../record/update-import-record";
import { asJsonValue } from "./as-json-value";

export type FinishRunInput = {
  record: OakcloudImportRow;
  ctx: Ctx;
  dryRun: boolean;
  report: OakcloudImportReport | null;
  code: string;
  notes?: string[];
};

// Writes the outcome of a run and its audit entry in one transaction. A preview ends PREVIEWED (even with blockers) or FAILED;
// an import ends DONE or FAILED. Only counts and the short code are written, never the password.
export async function finishImportRun(input: FinishRunInput): Promise<void> {
  const { record, ctx, dryRun, report, code } = input;
  const runNotes = input.notes ?? [];
  const finishedAt = new Date();
  await db.$transaction(async (tx) => {
    if (report !== null && dryRun) {
      await updateImportRecord(tx, record.id, {
        status: "PREVIEWED",
        dryRunReport: asJsonValue(report),
        errorCode: null,
        finishedAt,
        progressJson: Prisma.DbNull,
      });
      await writeAudit(tx, ctx, {
        action: IMPORT_AUDIT.previewFinished,
        resource: "backup",
        resourceId: record.id,
        summary: "Preview finished: " + report.workspaces.length + " workspace(s), " + report.blockers.length + " blocker(s).",
      });
      return;
    }
    if (report !== null) {
      await updateImportRecord(tx, record.id, {
        status: "DONE",
        runNotes,
        finalReport: asJsonValue(report),
        errorCode: null,
        finishedAt,
        progressJson: Prisma.DbNull,
      });
      await writeAudit(tx, ctx, {
        action: IMPORT_AUDIT.importFinished,
        resource: "backup",
        resourceId: record.id,
        summary: "Import finished: " + report.workspaces.length + " workspace(s).",
      });
      return;
    }
    await updateImportRecord(tx, record.id, { status: "FAILED", errorCode: code, runNotes, finishedAt, progressJson: Prisma.DbNull });
    await writeAudit(tx, ctx, {
      action: dryRun ? IMPORT_AUDIT.previewFailed : IMPORT_AUDIT.importFailed,
      resource: "backup",
      resourceId: record.id,
      summary: (dryRun ? "Preview" : "Import") + " did not finish (" + code + ").",
    });
  });
}
