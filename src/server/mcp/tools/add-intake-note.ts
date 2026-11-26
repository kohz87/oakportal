import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { writeReportNote } from "../report/write-report-note";
import { defineMcpTool } from "../define-mcp-tool";

export const addIntakeNoteTool = defineMcpTool({
  name: "add_intake_note",
  inputShape: {
    proposalId: z.string().trim().min(1).max(64),
    note: z.string().trim().min(1).max(2000),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "intake", "update");
    const item = await getScopedDb(ctx).proposal.findFirst({ where: { id: args.proposalId, status: "PENDING" }, select: { id: true } });
    if (!item) throw new NotFoundError("No pending intake item with that id.");
    await writeReportNote(ctx, {
      action: "INTAKE_NOTE_VIA_SCORE",
      resource: "intake",
      resourceId: item.id,
      proposalId: item.id,
      text: args.note,
    });
    return { noted: true, proposalId: item.id };
  },
});
