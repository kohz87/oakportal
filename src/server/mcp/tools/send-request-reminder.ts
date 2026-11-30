import { z } from "zod";
import { sendManualRequestReminder } from "@/server/requests/send-manual-request-reminder";
import { IDEMPOTENCY_KEY } from "../act/idempotency-key";
import { defineMcpTool } from "../define-mcp-tool";

// An act tool: sends a reminder now, about the items still waiting. It needs a request id, which a person or a trigger
// payload supplies; no read tool returns request ids yet.
export const sendRequestReminderTool = defineMcpTool({
  name: "send_request_reminder",
  inputShape: {
    requestId: z.string().trim().min(1).max(64),
    idempotencyKey: IDEMPOTENCY_KEY.optional(),
  },
  run: (ctx, args) => sendManualRequestReminder(ctx, args.requestId),
});
