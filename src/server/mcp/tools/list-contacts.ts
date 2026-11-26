import { z } from "zod";
import { listContacts } from "@/server/contacts/list-contacts";
import { defineMcpTool } from "../define-mcp-tool";

export const listContactsTool = defineMcpTool({
  name: "list_contacts",
  inputShape: {
    search: z.string().trim().max(200).optional(),
    contactType: z.enum(["INDIVIDUAL", "CORPORATE"]).optional(),
    limit: z.number().int().min(1).max(100).optional(),
  },
  run: (ctx, args) => listContacts(ctx, args),
});
