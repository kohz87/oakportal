import { z } from "zod";
import { requirePermission } from "@/lib/permissions/require-permission";
import { BACKUP_START_KEY } from "@/server/intake/appliers/agency-field-keys";
import { createAgentProposal } from "../propose";
import { defineMcpTool } from "../define-mcp-tool";

// Proposes a workspace backup. A person approves it, and it then runs as that person (needs backup:create). A restore is never
// proposed or offered by any tool.
export const startBackupProposalTool = defineMcpTool({
  name: "start_backup_proposal",
  inputShape: {
    name: z.string().trim().min(1).max(120).optional(),
  },
  run: async (ctx, args) => {
    await requirePermission(ctx, "backup", "create");
    const name = args.name ?? "";
    return createAgentProposal(ctx, {
      resource: "backup",
      title: "Take a workspace backup",
      summary: "Proposed taking a workspace backup" + (name ? ": " + name : "") + ".",
      changes: { op: "startBackup", name },
      fields: [{ fieldKey: BACKUP_START_KEY, label: "Take a workspace backup", incomingValue: name || "Automatic name" }],
    });
  },
});
