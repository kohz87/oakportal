import { z } from "zod";
import { COMPANY_STAGES } from "@/server/companies/schemas";
import { listCompanies } from "@/server/companies/list-companies";
import { defineMcpTool } from "../define-mcp-tool";

export const searchCompaniesTool = defineMcpTool({
  name: "search_companies",
  inputShape: {
    search: z.string().trim().max(100).optional(),
    stage: z.enum(COMPANY_STAGES).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  },
  run: (ctx, args) => listCompanies(ctx, args),
});
