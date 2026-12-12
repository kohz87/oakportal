import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { loadEnvelope } from "./load-envelope";
import { envelopeOnlySchema } from "./schemas";

// Why a closed envelope is closed: who and when, and the reason where there is one.
export interface EnvelopeClosure {
  kind: "VOIDED" | "DECLINED" | "EXPIRED";
  actor: string | null;
  at: Date | null;
  reason: string | null;
}

// The closure of an envelope that is voided, declined or lapsed, or null for any other envelope.
// Voided: the staff member who voided it. Declined: the signer who declined. Expired: the expiry moment (no one acted).
export async function getEnvelopeClosure(ctx: Ctx, input: unknown): Promise<EnvelopeClosure | null> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  await requirePermission(ctx, "esigning", "read");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  const status = effectiveEnvelopeStatus(envelope, new Date());
  const scoped = getScopedDb(ctx);
  if (status === "VOIDED") {
    const voided = await scoped.esigningEnvelopeEvent.findFirst({
      where: { envelopeId: envelope.id, action: "VOIDED" },
      orderBy: { createdAt: "desc" },
      select: { actorUserId: true },
    });
    const actorId = voided?.actorUserId ?? null;
    const names = await loadUserNames(ctx, actorId ? [actorId] : []);
    const actor = actorId ? (names.get(actorId) ?? "Former team member") : null;
    return { kind: "VOIDED", actor, at: envelope.voidedAt, reason: envelope.voidReason ? maskIdText(envelope.voidReason) : null };
  }
  if (status === "DECLINED") {
    const signer = await scoped.esigningEnvelopeRecipient.findFirst({
      where: { envelopeId: envelope.id, status: "DECLINED" },
      orderBy: { declinedAt: "desc" },
      select: { name: true, declinedAt: true, declineReason: true },
    });
    return {
      kind: "DECLINED",
      actor: signer ? maskIdText(signer.name) : null,
      at: signer?.declinedAt ?? null,
      reason: signer?.declineReason ? maskIdText(signer.declineReason) : null,
    };
  }
  if (status === "EXPIRED") return { kind: "EXPIRED", actor: null, at: envelope.expiresAt, reason: null };
  return null;
}
