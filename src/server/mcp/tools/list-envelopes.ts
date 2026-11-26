import { z } from "zod";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { ENVELOPE_STATUSES, ENVELOPE_TABS } from "@/server/esigning/schemas";
import { defineMcpTool } from "../define-mcp-tool";

// Envelope rows (title, status, company, counts); no links, emails or documents.
export const listEnvelopesTool = defineMcpTool({
  name: "list_envelopes",
  inputShape: {
    status: z.enum([...ENVELOPE_STATUSES, ...ENVELOPE_TABS]).optional(),
    companyId: z.string().trim().min(1).max(64).optional(),
    q: z.string().trim().max(200).optional(),
    page: z.number().int().min(1).max(1000).optional(),
  },
  run: (ctx, args) => listEnvelopes(ctx, args),
});
