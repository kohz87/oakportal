import { z } from "zod";
import { remindSigners } from "@/server/esigning/remind-signers";
import { IDEMPOTENCY_KEY } from "../act/idempotency-key";
import { defineMcpTool } from "../define-mcp-tool";

// An act tool: emails every signer still waiting on an envelope, each signer at most once an hour. The links are not changed.
export const remindSignersTool = defineMcpTool({
  name: "remind_signers",
  inputShape: {
    envelopeId: z.string().trim().min(1).max(64),
    idempotencyKey: IDEMPOTENCY_KEY.optional(),
  },
  run: (ctx, args) => remindSigners(ctx, { envelopeId: args.envelopeId }),
});
