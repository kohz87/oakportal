import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { voidEnvelope } from "../../../src/server/esigning/void-envelope";
import { findFinalisedDocument } from "./find-finalised-document";
import { makeEnvelope, type SeedSigner } from "./make-envelope";
import { signAsRecipient } from "./sign-as-recipient";

const KOPI = "Kopi Lane Holdings";
const HARBOUR = "Harbourline Logistics";
const KOPI_SIGNERS: readonly SeedSigner[] = [
  { name: "Daniel Koh", email: "daniel.koh@kopilane.example.com", role: "Director" },
  { name: "Priya Nair", email: "priya.nair@kopilane.example.com", role: "Director" },
];
const HARBOUR_SIGNERS: readonly SeedSigner[] = [
  { name: "Farid Rahman", email: "farid.rahman@harbourline.example.com", role: "Managing director" },
];

// Four made-up envelopes for the oaktree workspace, built through the real e-signing services as the signed-in
// Admin (staffCtx) and the public signing services: a draft, a sent one waiting on its second signer, a completed
// one (certificate and signed copies exist) and a voided one. Each is skipped when an envelope with its title exists.
export async function seedEsigning(db: PrismaClient, workspaceId: string, staffCtx: Ctx): Promise<void> {
  process.env.APP_PUBLIC_URL ||= process.env.APP_URL || "http://localhost:3000";
  const exists = async (title: string) => (await db.esigningEnvelope.count({ where: { workspaceId, title } })) > 0;

  const draftTitle = "AGM notice for signature - Kopi Lane Holdings";
  if (!(await exists(draftTitle))) {
    const doc = await findFinalisedDocument(db, workspaceId, KOPI, "Notice of annual general meeting");
    await makeEnvelope(staffCtx, {
      title: draftTitle,
      message: "Please sign the notice so we can circulate it to shareholders.",
      companyId: doc.companyId,
      generatedDocumentId: doc.id,
      signers: KOPI_SIGNERS,
      send: false,
    });
  }

  const sentTitle = "Directors' resolution - Kopi Lane Holdings (awaiting second director)";
  if (!(await exists(sentTitle))) {
    const doc = await findFinalisedDocument(db, workspaceId, KOPI, "Directors' resolution");
    const made = await makeEnvelope(staffCtx, {
      title: sentTitle,
      message: "Written resolution approving the accounts. Daniel signs first, then Priya.",
      companyId: doc.companyId,
      generatedDocumentId: doc.id,
      signers: KOPI_SIGNERS,
      send: true,
    });
    await signAsRecipient(staffCtx, made.envelopeId, made.signerIds[0] ?? "", KOPI_SIGNERS[0]?.name ?? "");
  }

  const doneTitle = "Engagement letter - Kopi Lane Holdings (signed)";
  if (!(await exists(doneTitle))) {
    const doc = await findFinalisedDocument(db, workspaceId, KOPI, "Engagement letter");
    const made = await makeEnvelope(staffCtx, {
      title: doneTitle,
      message: "Annual engagement letter for your signature.",
      companyId: doc.companyId,
      generatedDocumentId: doc.id,
      signers: KOPI_SIGNERS,
      send: true,
    });
    for (const [i, signer] of KOPI_SIGNERS.entries()) {
      await signAsRecipient(staffCtx, made.envelopeId, made.signerIds[i] ?? "", signer.name);
    }
  }

  const voidTitle = "Engagement letter - Harbourline Logistics (voided)";
  if (!(await exists(voidTitle))) {
    const doc = await findFinalisedDocument(db, workspaceId, HARBOUR, "Engagement letter");
    const made = await makeEnvelope(staffCtx, {
      title: voidTitle,
      message: "Annual engagement letter for your signature.",
      companyId: doc.companyId,
      generatedDocumentId: doc.id,
      signers: HARBOUR_SIGNERS,
      send: true,
    });
    await voidEnvelope(staffCtx, { envelopeId: made.envelopeId, reason: "Fee wording changed; a new letter will be sent." });
  }
}
