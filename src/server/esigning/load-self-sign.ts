import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadActiveMemberEmail } from "@/lib/workspace/load-active-member-email";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { findOwnSigner } from "./find-own-signer";
import { LIVE_STATUSES } from "./live-statuses";
import { envelopeOnlySchema } from "./schemas";
import { isMyTurn, type SigningOrderMode } from "./public/is-my-turn";

export interface SelfSign {
  recipientId: string;
  signatureBoxes: number;
  initialsBoxes: number;
  hasSignature: boolean;
  hasInitials: boolean;
  canUseSaved: boolean;
}

// Whether the signed-in person is a signer on this envelope who may sign now, and what they could sign with. Null (never an
// error) for an agent, a signed-out ctx, an envelope that is not open for signing, a person who is not the one signer whose
// account email matches, a row with no live link, or when it is not their turn. Reads no picture, only whether one is saved.
export async function loadSelfSign(ctx: Ctx, input: unknown, now: Date = new Date()): Promise<SelfSign | null> {
  if (ctx.actor === "agent" || ctx.userId === null) return null;
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  await requirePermission(ctx, "esigning", "read");
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({
    where: { id: envelopeId, deletedAt: null },
    select: { id: true, status: true, expiresAt: true, signingOrder: true },
  });
  if (!envelope || !(LIVE_STATUSES as string[]).includes(envelope.status)) return null;
  if (effectiveEnvelopeStatus(envelope, now) === "EXPIRED") return null;
  const email = await loadActiveMemberEmail(ctx.workspaceId, ctx.userId);
  if (!email) return null;
  const rows = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id },
    select: { id: true, type: true, email: true, status: true, signingOrder: true, signingGroup: true, removedAt: true, accessTokenEncrypted: true },
  });
  const me = findOwnSigner(rows, email);
  if (!me || !me.accessTokenEncrypted) return null;
  if (!isMyTurn(rows, me, envelope.signingOrder as SigningOrderMode)) return null;
  const definitions = await scoped.esigningDocumentFieldDefinition.findMany({
    where: { recipientId: me.id },
    select: { type: true },
  });
  const signatureBoxes = definitions.filter((d) => d.type === "SIGNATURE").length;
  const initialsBoxes = definitions.filter((d) => d.type === "INITIALS").length;
  const specimen = await scoped.signatureSpecimen.findFirst({
    where: { userId: ctx.userId },
    select: { signatureFileId: true, initialsFileId: true },
  });
  const hasSignature = Boolean(specimen?.signatureFileId);
  const hasInitials = Boolean(specimen?.initialsFileId);
  const canUseSaved = hasSignature && (signatureBoxes > 0 || (initialsBoxes > 0 && hasInitials));
  return { recipientId: me.id, signatureBoxes, initialsBoxes, hasSignature, hasInitials, canUseSaved };
}
