import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { MailMessage } from "./types";

export type OutboxStatusValue = "QUEUED" | "SENT" | "FAILED";

// Inserts an OutboxEmail row for the workspace and returns its id. Pass the caller's transaction as tx to write the row in it. transport ("outbox", "smtp" or "graph") is how the mail was or will be sent.
export async function recordOutbox(
  ctx: Ctx,
  msg: MailMessage,
  status: OutboxStatusValue,
  error?: string,
  tx?: ScopedTx,
  transport?: string,
): Promise<string> {
  const row = await (tx ?? getScopedDb(ctx)).outboxEmail.create({
    data: {
      workspaceId: ctx.workspaceId, // Prisma's create type still requires it; the scoped client enforces the same value.
      to: msg.to,
      cc: msg.cc ?? [],
      subject: msg.subject,
      textBody: msg.text,
      htmlBody: msg.html ?? null,
      status,
      error: error ?? null,
      sentAt: status === "SENT" ? new Date() : null,
      transport: transport ?? null,
    },
  });
  return row.id;
}
