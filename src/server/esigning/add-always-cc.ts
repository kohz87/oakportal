import type { EsigningRecipientAccessMode } from "@/generated/prisma/enums";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { NotFoundError } from "@/lib/errors";
import { nameFromEmail } from "@/lib/labels/name-from-email";
import { accessModeFor } from "./access-mode-for";
import { pickSignerColor } from "./signer-colors";

// Adds the always-CC addresses to an envelope as CC rows, skipping any address already on it (removed rows included, since the
// email is unique per envelope and type). Runs inside the caller's transaction; no audit of its own.
export async function addAlwaysCc(tx: ScopedTx, ctx: Ctx, envelopeId: string, emails: readonly string[]): Promise<void> {
  if (emails.length === 0) return;
  const envelope = await tx.esigningEnvelope.findFirst({ where: { id: envelopeId }, select: { deliveryMethod: true } });
  if (!envelope) throw new NotFoundError("Envelope not found.");
  const existing = await tx.esigningEnvelopeRecipient.findMany({ where: { envelopeId, type: "CC" }, select: { email: true } });
  const known = new Set(existing.map((row) => (row.email ?? "").toLowerCase()));
  const rows: {
    workspaceId: string; envelopeId: string; type: "CC"; name: string; email: string; role: string;
    accessMode: EsigningRecipientAccessMode; colorTag: string;
  }[] = [];
  for (const email of emails) {
    const key = email.toLowerCase();
    if (known.has(key)) continue;
    known.add(key);
    rows.push({
      workspaceId: ctx.workspaceId,
      envelopeId,
      type: "CC",
      name: nameFromEmail(email),
      email,
      role: "CC",
      accessMode: accessModeFor(envelope.deliveryMethod, false),
      colorTag: pickSignerColor(rows.length),
    });
  }
  if (rows.length > 0) await tx.esigningEnvelopeRecipient.createMany({ data: rows });
}
