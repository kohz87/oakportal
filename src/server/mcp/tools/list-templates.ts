import { z } from "zod";
import { listTemplates } from "@/server/templates/list-templates";
import { TEMPLATE_CATEGORIES } from "@/server/templates/schemas";
import { toAgentTemplate } from "../output/to-agent-template";
import { defineMcpTool } from "../define-mcp-tool";

// A read tool: the active templates a company document can be made from, with the answers each one needs.
export const listTemplatesTool = defineMcpTool({
  name: "list_templates",
  inputShape: {
    q: z.string().trim().max(200).optional(),
    category: z.enum(TEMPLATE_CATEGORIES).optional(),
  },
  run: async (ctx, args) => {
    const rows = await listTemplates(ctx, args);
    return rows.filter((row) => row.isActive && !row.wordFileMissing && row.wordNeeds.length === 0).map(toAgentTemplate);
  },
});
