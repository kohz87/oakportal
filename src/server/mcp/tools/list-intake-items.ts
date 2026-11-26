import { z } from "zod";
import { INTAKE_KINDS } from "@/server/intake/intake-kind";
import { listIntakeItems } from "@/server/intake/list-intake-items";
import { defineMcpTool } from "../define-mcp-tool";

export const listIntakeItemsTool = defineMcpTool({
  name: "list_intake_items",
  inputShape: { kind: z.enum(INTAKE_KINDS).optional() },
  run: (ctx, args) => listIntakeItems(ctx, args),
});
