import { z } from "zod";
import { findTemplatesAskingPeople } from "@/server/generation/person-answers/find-templates-asking-people";
import { listTemplates } from "@/server/templates/list-templates";
import { TEMPLATE_CATEGORIES } from "@/server/templates/schemas";
import { listNeededKeys } from "@/server/generation/list-needed-keys";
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
    const asking = await findTemplatesAskingPeople(ctx, rows.filter((row) => row.wordTemplate).map((row) => row.id));
    const offered = rows.filter((row) => row.isActive && !row.wordFileMissing && row.wordNeeds.length === 0 && !row.wordNeedsAgreement && !asking.has(row.id));
    // The same keys generate_document accepts.
    const needed = await listNeededKeys(ctx, offered.map((row) => row.id));
    return offered.map((row) => toAgentTemplate(row, needed.get(row.id) ?? { keys: [], withText: null }));
  },
});
