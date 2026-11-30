import { prepareAgentEnvelope } from "@/server/esigning/prepare-agent-envelope";
import { prepareAgentEnvelopeSchema } from "@/server/esigning/prepare-agent-envelope-schema";
import { IDEMPOTENCY_KEY } from "../act/idempotency-key";
import { defineMcpTool } from "../define-mcp-tool";

// An act tool: starts a draft e-signing envelope for a company's contacts now, without approval. The draft is never sent here;
// a person sends it through send_envelope_proposal. Signer addresses come from the contact records, never from the input.
export const prepareEnvelopeTool = defineMcpTool({
  name: "prepare_envelope",
  inputShape: {
    ...prepareAgentEnvelopeSchema.shape,
    idempotencyKey: IDEMPOTENCY_KEY.optional(),
  },
  run: async (ctx, args) => ({
    ...(await prepareAgentEnvelope(ctx, args)),
    next: "Ask a person to send it with send_envelope_proposal.",
  }),
});
