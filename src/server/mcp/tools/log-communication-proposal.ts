import { z } from "zod";
import { COMMUNICATION_CHANNELS, COMMUNICATION_DIRECTIONS } from "@/server/communication/schemas";
import { isProposed } from "@/lib/proposals/is-proposed";
import { logCommunication } from "@/server/communication/log-communication";
import { defineMcpTool } from "../define-mcp-tool";

// logCommunication turns an agent's call into a PENDING proposal, so this only returns the proposal id.
export const logCommunicationProposalTool = defineMcpTool({
  name: "log_communication_proposal",
  inputShape: {
    companyId: z.string().trim().min(1).max(64),
    channel: z.enum(COMMUNICATION_CHANNELS),
    direction: z.enum(COMMUNICATION_DIRECTIONS),
    subject: z.string().trim().min(1).max(200).optional(),
    body: z.string().trim().min(1).max(20000),
    fromEmail: z.email().max(254).optional(),
    toEmails: z.array(z.email().max(254)).max(50).optional(),
    sentAt: z.iso.datetime().optional(),
  },
  run: async (ctx, args) => {
    const row = await logCommunication(ctx, args);
    return { proposed: true, proposalId: isProposed(row) ? row.proposalId : row.id };
  },
});
