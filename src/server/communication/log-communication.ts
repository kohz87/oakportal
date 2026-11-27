import type { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeCommunication } from "./propose-communication";
import { logCommunicationSchema } from "./schemas";

export type LogCommunicationInput = z.input<typeof logCommunicationSchema>;

// Records a manually logged communication against a live company, with an audit entry in the same transaction.
// Agent callers get a PENDING Proposal instead; nothing is written to Communication until a person approves it.
export async function logCommunication(ctx: Ctx, input: LogCommunicationInput) {
  const data = parseOrThrow(logCommunicationSchema, input);
  await requirePermission(ctx, "communication", "create");
  const scoped = getScopedDb(ctx);
  const company = await scoped.company.findFirst({
    where: { id: data.companyId, deletedAt: null },
    select: { id: true, name: true },
  });
  if (!company) throw new NotFoundError("Company not found.");
  const channelLabel = data.channel.replace(/_CHANNEL$/, "").replace(/_/g, " ").toLowerCase();
  const sentAt = data.sentAt ?? new Date();
  const subject = data.subject ?? null;
  const direction = data.direction.toLowerCase();
  if (ctx.actor === "agent") {
    return proposeCommunication(
      ctx,
      {
        companyId: company.id,
        channel: data.channel,
        direction: data.direction,
        subject,
        body: data.body,
        fromEmail: data.fromEmail ?? null,
        toEmails: data.toEmails,
        sentAt: sentAt.toISOString(),
      },
      "Drafted by " + (ctx.actorName ?? "agent") + ": logged " + direction + " " + channelLabel + " for " + company.name,
    );
  }
  return scoped.$transaction(async (tx) => {
    const row = await tx.communication.create({
      data: {
        workspaceId: ctx.workspaceId,
        companyId: company.id,
        channel: data.channel,
        direction: data.direction,
        subject,
        body: data.body,
        fromEmail: data.fromEmail ?? null,
        toEmails: data.toEmails,
        fromUserId: ctx.userId,
        sentAt,
      },
    });
    await writeAudit(tx, ctx, {
      action: "COMMUNICATION_LOGGED",
      resource: "communication",
      resourceId: row.id,
      summary: "Logged " + direction + " " + channelLabel + " for " + company.name,
      after: { companyId: company.id, channel: data.channel, direction: data.direction, sentAt: sentAt.toISOString() },
    });
    return row;
  });
}
