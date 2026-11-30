import { z } from "zod";
import { sendClientEmail } from "@/server/communication/send-client-email";
import { IDEMPOTENCY_KEY } from "../act/idempotency-key";
import { defineMcpTool } from "../define-mcp-tool";

// An act tool: the email goes out at once, to the contacts the server finds on file. No address is taken from the caller.
export const sendClientEmailTool = defineMcpTool({
  name: "send_client_email",
  inputShape: {
    companyId: z.string().trim().min(1).max(64),
    contactIds: z.array(z.string().trim().min(1).max(64)).min(1).max(10),
    subject: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(8000),
    idempotencyKey: IDEMPOTENCY_KEY.optional(),
  },
  run: (ctx, args) => sendClientEmail(ctx, args),
});
