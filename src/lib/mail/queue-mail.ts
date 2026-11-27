import type { Ctx } from "@/lib/ctx/types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import type { ScopedTx } from "@/server/intake/scoped-tx";
import { mailMessageSchema } from "./mail-schema";
import { recordOutbox } from "./record-outbox";
import type { MailMessage } from "./types";

// Step one of sending a mail that must commit with a database change: validates it and writes the QUEUED outbox row inside
// the caller's transaction. After the transaction commits, call sendQueuedMail with the returned id and message.
export async function queueMail(ctx: Ctx, tx: ScopedTx, msg: MailMessage): Promise<{ id: string; message: MailMessage }> {
  const message = parseOrThrow(mailMessageSchema, msg);
  return { id: await recordOutbox(ctx, message, "QUEUED", undefined, tx), message };
}
