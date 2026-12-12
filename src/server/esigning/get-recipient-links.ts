import type { Ctx } from "@/lib/ctx/types";
import { writeAudit } from "@/lib/audit/write-audit";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { buildSigningLink } from "./build-signing-link";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { envelopeOnlySchema } from "./schemas";
import { signingBaseUrl } from "./signing-base-url";

// The signing links of the signers still to sign, for staff to copy and send by hand. Each use is audited, without the links.
// A link is shown only on a live envelope that has not lapsed; a signer who has signed is left out.
export async function getRecipientLinks(ctx: Ctx, input: unknown): Promise<{ links: { name: string; url: string }[] }> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  personUserId(ctx, "copy signing links");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope has links to copy.");
  assertNotLapsed(envelope);
  const signers = await getScopedDb(ctx).esigningEnvelopeRecipient.findMany({
    where: {
      envelopeId: envelope.id,
      type: "SIGNER",
      removedAt: null,
      status: { in: ["NOTIFIED", "VIEWED"] },
      accessTokenEncrypted: { not: null },
    },
    select: { name: true, accessTokenEncrypted: true },
    orderBy: { createdAt: "asc" },
  });
  if (signers.length === 0) throw new ConflictError("No signer has a link to copy now.");
  const base = signingBaseUrl();
  const links = signers.map((signer) => ({
    name: signer.name,
    url: buildSigningLink(base, decryptText(signer.accessTokenEncrypted ?? "")),
  }));
  await getScopedDb(ctx).$transaction(async (tx) => {
    await writeAudit(tx, ctx, {
      action: "ESIGNING_LINK_COPIED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Showed the signing links for " + signers.map((signer) => signer.name).join(", ") + " to staff",
    });
  });
  return { links: links.map(({ name, url }) => ({ name, url })) };
}
