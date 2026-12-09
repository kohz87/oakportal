import { z } from "zod";
import { remindDraft } from "@/server/forms/remind-draft";
import { IDEMPOTENCY_KEY } from "../act/idempotency-key";
import { defineMcpTool } from "../define-mcp-tool";

// An act tool: emails the resume link to the address a respondent typed on a saved form draft. Needs the form and draft ids,
// which a person or a trigger payload supplies.
export const remindFormDraftTool = defineMcpTool({
  name: "remind_form_draft",
  inputShape: {
    formId: z.string().trim().min(1).max(64),
    draftId: z.string().trim().min(1).max(64),
    idempotencyKey: IDEMPOTENCY_KEY.optional(),
  },
  run: async (ctx, args) => {
    const { maybeSent } = await remindDraft(ctx, { formId: args.formId, draftId: args.draftId });
    return maybeSent
      ? { reminded: true, maybeSent: true, note: "The email may have been sent. Do not send it again; a person should check the Sent Items of the shared mailbox." }
      : { reminded: true };
  },
});
