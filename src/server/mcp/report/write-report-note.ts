import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface ReportNoteInput {
  action: string;
  resource: string;
  resourceId: string;
  proposalId?: string;
  text: string;
}

// Score's report-back note. There is no comment table, so the note is an audit row on the record it concerns (the task
// or the intake item): it shows in that record's history, tagged "Via Score", and it changes nothing else.
export async function writeReportNote(ctx: Ctx, input: ReportNoteInput): Promise<void> {
  const summary = ("Via Score: " + input.text).slice(0, 240);
  await getScopedDb(ctx).$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId,
      proposalId: input.proposalId,
      summary,
      actorName: ctx.actorName,
      after: { text: input.text },
    }),
  );
}
