import { z } from "zod";
import { getCompany } from "@/server/companies/get-company";
import { defineMcpTool } from "../define-mcp-tool";

export const getCompanyTool = defineMcpTool({
  name: "get_company",
  inputShape: { companyId: z.string().trim().min(1).max(64) },
  run: (ctx, args) => getCompany(ctx, args),
});
