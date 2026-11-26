import { z } from "zod";
import { getDeadline } from "@/server/deadlines/get-deadline";
import { defineMcpTool } from "../define-mcp-tool";

export const getDeadlineTool = defineMcpTool({
  name: "get_deadline",
  inputShape: { deadlineId: z.string().trim().min(1).max(64) },
  run: (ctx, args) => getDeadline(ctx, args),
});
