import { z } from "zod";
import { isProposed } from "@/lib/proposals/is-proposed";
import { createTask } from "@/server/tasks/create-task";
import { defineMcpTool } from "../define-mcp-tool";

// createTask turns an agent's call into a PENDING proposal, so this only returns the proposal id.
export const createTaskProposalTool = defineMcpTool({
  name: "create_task_proposal",
  inputShape: {
    title: z.string().trim().min(1).max(300),
    description: z.string().trim().max(5000).optional(),
    companyId: z.string().trim().min(1).max(64).optional(),
    dueDate: z.iso.date().optional(),
    priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  },
  run: async (ctx, args) => {
    const result = await createTask(ctx, args);
    return { proposed: true, proposalId: isProposed(result) ? result.proposalId : null };
  },
});
