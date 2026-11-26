import { z } from "zod";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { defineMcpTool } from "../define-mcp-tool";
import { toAgentEnvelope } from "../output/to-agent-envelope";

export const getEnvelopeTool = defineMcpTool({
  name: "get_envelope",
  inputShape: { envelopeId: z.string().trim().min(1).max(64) },
  run: async (ctx, args) => toAgentEnvelope(await getEnvelope(ctx, args)),
});
