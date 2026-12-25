import type { Ctx } from "../../../src/lib/ctx/types";
import { getScopedDb } from "../../../src/lib/db/scoped";
import { getRecipientLink } from "../../../src/server/esigning/get-recipient-link";
import { publicSigningCtx } from "../../../src/server/esigning/public/public-signing-ctx";
import { recordConsent } from "../../../src/server/esigning/public/record-consent";
import { resolveSigningToken } from "../../../src/server/esigning/public/resolve-signing-token";
import { submitSignature } from "../../../src/server/esigning/public/submit-signature";
import { signatureDataUrl } from "./signature-data-url";

// Signs as one signer the way the public page does: resolve the token, give consent, submit a drawn signature.
// Uses the signer's current link (a later signer's link exists only once the earlier signers have signed).
export async function signAsRecipient(staffCtx: Ctx, envelopeId: string, recipientId: string, name: string): Promise<boolean> {
  const { url } = await getRecipientLink(staffCtx, { envelopeId, recipientId });
  const token = decodeURIComponent(url.slice(url.lastIndexOf("/s/") + 3));
  const resolved = await resolveSigningToken(token);
  if (!resolved || resolved.recipientId !== recipientId) throw new Error("Seed bug: the signing token for " + name + " did not resolve");
  const ctx = publicSigningCtx(resolved.workspaceId, name, recipientId);
  const now = new Date();
  const signer = await getScopedDb(ctx).esigningEnvelopeRecipient.findFirst({ where: { id: recipientId }, select: { sessionVersion: true } });
  if (!signer) throw new Error("Seed bug: the signer " + name + " is gone");
  await recordConsent(ctx, { recipientId, envelopeId, sessionVersion: signer.sessionVersion, ip: "203.0.113.20", userAgent: "Seed browser", now });
  // Each signature and initials box is applied on its own, as on the page.
  const boxes = await getScopedDb(ctx).esigningDocumentFieldDefinition.findMany({
    where: { recipientId, type: { in: ["SIGNATURE", "INITIALS"] } },
    select: { id: true },
  });
  const result = await submitSignature(ctx, {
    envelopeId,
    recipientId,
    signatureDataUrl: signatureDataUrl(),
    inputs: Object.fromEntries(boxes.map((box) => [box.id, "on"])),
    accessVerified: true,
    ip: "203.0.113.20",
    userAgent: "Seed browser",
    now,
  });
  return result.completed;
}
