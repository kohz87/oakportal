import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { getEncryptionKey } from "@/lib/crypto/encryption-key";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { buildSigningLink } from "./build-signing-link";
import { loadSelfSign } from "./load-self-sign";
import { personUserId } from "./person-user-id";
import { signNowSchema } from "./schemas";
import { signingBaseUrl } from "./signing-base-url";
import { handoffMac } from "./public/handoff-mac";

const HAND_OFF_SECONDS = 120;

// Opens the signing page for the signed-in person's own signer row, through a short-lived signed hand-off link. The link is
// returned to the browser only; nothing is mailed, and no envelope data changes. The URL is never written to the audit trail.
export async function startSignNow(ctx: Ctx, input: unknown): Promise<{ url: string }> {
  const data = parseOrThrow(signNowSchema, input);
  const userId = personUserId(ctx, "sign from Oakportal");
  const self = await loadSelfSign(ctx, { envelopeId: data.envelopeId });
  if (!self) throw new ConflictError("You cannot sign this envelope now. Refresh the page to see where it stands.");
  if (data.mode === "auto" && !self.canUseSaved) throw new ConflictError("Save a signature first.");
  const scoped = getScopedDb(ctx);
  const recipient = await scoped.esigningEnvelopeRecipient.findFirst({
    where: { id: self.recipientId },
    select: { accessTokenEncrypted: true, sessionVersion: true },
  });
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: data.envelopeId }, select: { title: true } });
  if (!recipient?.accessTokenEncrypted || !envelope) {
    throw new ConflictError("You cannot sign this envelope now. Refresh the page to see where it stands.");
  }
  const token = decryptText(recipient.accessTokenEncrypted);
  let base: string;
  try {
    base = signingBaseUrl();
  } catch {
    throw new ValidationError("The signing site address is not set up. Ask an administrator.");
  }
  const expiresAtSec = Math.floor(Date.now() / 1000) + HAND_OFF_SECONDS;
  const mac = handoffMac(getEncryptionKey(), {
    recipientId: self.recipientId,
    userId,
    sessionVersion: recipient.sessionVersion,
    mode: data.mode,
    expiresAtSec,
  });
  const query = [
    "u=" + encodeURIComponent(userId),
    "x=" + expiresAtSec,
    "m=" + data.mode,
    "s=" + encodeURIComponent(mac),
  ].join("&");
  const url = buildSigningLink(base, token) + "/enter?" + query;
  await scoped.$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "ESIGNING_SIGN_NOW_STARTED",
      resource: "esigning",
      resourceId: data.envelopeId,
      summary: "Opened the signing page to sign " + envelope.title,
    });
  });
  return { url };
}
