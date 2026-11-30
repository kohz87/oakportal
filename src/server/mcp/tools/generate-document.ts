import { z } from "zod";
import { generateAgentDocument } from "@/server/generation/generate-agent-document";
import { IDEMPOTENCY_KEY } from "../act/idempotency-key";
import { defineMcpTool } from "../define-mcp-tool";

// An act tool: makes a draft from a template for a company now, with no approval. The draft is never finalised, filed or sent.
export const generateDocumentTool = defineMcpTool({
  name: "generate_document",
  inputShape: {
    templateId: z.string().trim().min(1).max(64),
    companyId: z.string().trim().min(1).max(64),
    answers: z.record(z.string().trim().min(1).max(100), z.string().max(500)).optional(),
    idempotencyKey: IDEMPOTENCY_KEY.optional(),
  },
  run: async (ctx, args) => ({
    ...(await generateAgentDocument(ctx, {
      templateId: args.templateId,
      companyId: args.companyId,
      answers: args.answers ?? {},
    })),
    next: "A person reviews and finalises it before it can be signed or sent.",
  }),
});
