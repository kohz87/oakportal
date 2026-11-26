import { z } from "zod";
import { listForms } from "@/server/forms/list-forms";
import { defineMcpTool } from "../define-mcp-tool";

export const listFormsTool = defineMcpTool({
  name: "list_forms",
  inputShape: { status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED", "all"]).optional() },
  run: (ctx, args) => listForms(ctx, args),
});
