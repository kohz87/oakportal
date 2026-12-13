import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { LocalDiskProvider } from "@/lib/storage/local-disk-provider";
import { buildEml } from "./build-eml";
import { loadMailAttachments } from "./load-mail-attachments";
import { recordOutbox } from "./record-outbox";
import type { MailMessage } from "./types";

// Outbox mode: store the mail as QUEUED, write storage/outbox/<id>.txt, then mark it SENT.
// If the file write fails the row stays QUEUED so it can be retried.
export async function writeOutbox(ctx: Ctx, msg: MailMessage): Promise<string> {
  const id = await recordOutbox(ctx, msg, "QUEUED", undefined, undefined, "outbox");
  const eml = buildEml(id, msg, new Date(), await loadMailAttachments(ctx, "outbox", msg));
  await new LocalDiskProvider().put("outbox/" + id + ".txt", new TextEncoder().encode(eml));
  await getScopedDb(ctx).outboxEmail.update({ where: { id }, data: { status: "SENT", sentAt: new Date() } });
  return id;
}
