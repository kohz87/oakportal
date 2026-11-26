import { z } from "zod";
import { listSubmissions } from "@/server/forms/list-submissions";
import { defineMcpTool } from "../define-mcp-tool";

// Who answered, when and the review status. No answers and no uploaded files, so no attachment bytes.
export const listFormResponsesTool = defineMcpTool({
  name: "list_form_responses",
  inputShape: {
    formId: z.string().trim().min(1).max(64),
    filter: z.enum(["all", "new", "flagged", "reviewed", "intake"]).optional(),
    q: z.string().trim().max(120).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  },
  run: async (ctx, { limit, ...args }) => (await listSubmissions(ctx, args)).slice(0, limit ?? 50),
});
