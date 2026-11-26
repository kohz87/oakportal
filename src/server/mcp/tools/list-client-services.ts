import { z } from "zod";
import { listClientServices } from "@/server/client-services/list-client-services";
import { defineMcpTool } from "../define-mcp-tool";

export const listClientServicesTool = defineMcpTool({
  name: "list_client_services",
  inputShape: { companyId: z.string().trim().min(1).max(64) },
  run: (ctx, args) => listClientServices(ctx, args),
});
