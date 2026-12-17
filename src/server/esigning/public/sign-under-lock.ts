import type { Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { writeAudit } from "@/lib/audit/write-audit";
import { activateNextSigners } from "./activate-next-signers";
import { isMyTurn, type SigningOrderMode, type TurnRecipient } from "./is-my-turn";
import type { PlannedWrite } from "./plan-field-values";
import { takeDrafts } from "./take-drafts";
import { writeSigningEvent } from "./write-signing-event";

export interface SignUnderLockInput {
  envelopeId: string;
  recipientId: string;
  writes: PlannedWrite[];
  signatureFileId: string | null;
  initialsFileId: string | null;
  now: Date;
  ip: string | null;
  userAgent: string | null;
  todayValue: string;
  /** How the signer got in, kept on the SIGNED event. */
  eventMetadata?: Prisma.InputJsonValue;
}

export interface SignOutcome {
  completed: boolean;
  activatedRecipientIds: string[];
  /** Picture files of the replaced drafts, to discard after commit. */
  draftFileIds: string[];
}

// Runs the signing inside one transaction. A per-envelope advisory lock serialises the last two signers, so exactly one
// of them sees everyone else signed and completes the envelope.
export async function signUnderLock(ctx: Ctx, input: SignUnderLockInput): Promise<SignOutcome> {
  const db = getScopedDb(ctx);
  return db.$transaction(async (tx: ScopedTx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${input.envelopeId}))`;
    const envelope = await tx.esigningEnvelope.findFirst({ where: { id: input.envelopeId, workspaceId: ctx.workspaceId } });
    if (!envelope || (envelope.status !== "SENT" && envelope.status !== "IN_PROGRESS")) {
      throw new ConflictError("This document is no longer open for signing.");
    }
    const rows = await tx.esigningEnvelopeRecipient.findMany({
      where: { workspaceId: ctx.workspaceId, envelopeId: input.envelopeId },
      select: { id: true, type: true, status: true, signingOrder: true, signingGroup: true, removedAt: true },
    });
    const me = rows.find((r) => r.id === input.recipientId);
    const mode = envelope.signingOrder as SigningOrderMode;
    if (!me || !isMyTurn(rows, me, mode)) throw new ConflictError("It is not your turn to sign yet.");
    // The saved progress goes first: what is stored as signed is exactly what was submitted, and nothing of a draft stays.
    const draftFileIds = await takeDrafts(tx, { recipientId: input.recipientId });
    for (const write of input.writes) {
      const imageFileId = write.image === "signature" ? input.signatureFileId : write.image === "initials" ? input.initialsFileId : null;
      await tx.esigningDocumentFieldValue.upsert({
        where: { fieldDefinitionId_recipientId: { fieldDefinitionId: write.fieldId, recipientId: input.recipientId } },
        create: {
          workspaceId: ctx.workspaceId,
          fieldDefinitionId: write.fieldId,
          recipientId: input.recipientId,
          value: write.value,
          signatureFileId: imageFileId,
          filledAt: input.now,
          signedAt: input.now,
        },
        update: {
          value: write.value,
          signatureFileId: imageFileId,
          filledAt: input.now,
          signedAt: input.now,
        },
      });
    }
    const signed = await tx.esigningEnvelopeRecipient.updateMany({
      where: { id: input.recipientId, workspaceId: ctx.workspaceId, status: { notIn: ["SIGNED", "DECLINED"] } },
      data: { status: "SIGNED", signedAt: input.now, signedIp: input.ip, signedUserAgent: input.userAgent },
    });
    if (signed.count !== 1) throw new ConflictError("You have already signed this document.");
    await writeSigningEvent(tx, ctx, {
      envelopeId: input.envelopeId,
      recipientId: input.recipientId,
      action: "SIGNED",
      ip: input.ip,
      userAgent: input.userAgent,
      metadata: input.eventMetadata,
    });
    await writeAudit(tx, ctx, {
      action: "SIGNED",
      resource: "esigning",
      resourceId: input.envelopeId,
      summary: (me.type === "SIGNER" ? "Signed" : "Recorded") + " by a signer on envelope " + envelope.title,
    });
    const after: TurnRecipient[] = rows.map((r) => (r.id === input.recipientId ? { ...r, status: "SIGNED" } : r));
    const openSigners = after.filter((r) => r.type === "SIGNER" && !r.removedAt && r.status !== "SIGNED");
    if (openSigners.length === 0) {
      const done = await tx.esigningEnvelope.updateMany({
        where: { id: input.envelopeId, workspaceId: ctx.workspaceId, status: { in: ["SENT", "IN_PROGRESS"] } },
        data: { status: "COMPLETED", completedAt: input.now, pdfGenerationStatus: "PENDING", pdfGenerationError: null },
      });
      if (done.count === 1) {
        await writeSigningEvent(tx, ctx, { envelopeId: input.envelopeId, recipientId: null, action: "COMPLETED", ip: null, userAgent: null });
      }
      return { completed: done.count === 1, activatedRecipientIds: [], draftFileIds };
    }
    if (envelope.status === "SENT") {
      await tx.esigningEnvelope.updateMany({
        where: { id: input.envelopeId, workspaceId: ctx.workspaceId, status: "SENT" },
        data: { status: "IN_PROGRESS" },
      });
    }
    const activatedRecipientIds = await activateNextSigners(tx, ctx.workspaceId, input.envelopeId, mode);
    return { completed: false, activatedRecipientIds, draftFileIds };
  });
}
