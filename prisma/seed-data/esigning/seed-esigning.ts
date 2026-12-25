import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { voidEnvelope } from "../../../src/server/esigning/void-envelope";
import { findDirectors } from "./find-directors";
import { findFinalisedDocument } from "./find-finalised-document";
import { makeEnvelope } from "./make-envelope";
import { signAsRecipient } from "./sign-as-recipient";

const KOPI = "Kopi Lane Holdings";
const HARBOUR = "Harbourline Logistics";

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
      signers: await findDirectors(db, workspaceId, doc.companyId),
      send: false,
    });
  }

  const sentTitle = "Directors' resolution - Kopi Lane Holdings (awaiting second director)";
  if (!(await exists(sentTitle))) {
    const doc = await findFinalisedDocument(db, workspaceId, KOPI, "Directors' resolution");
    const signers = await findDirectors(db, workspaceId, doc.companyId);
    const made = await makeEnvelope(staffCtx, {
      title: sentTitle,
      message: "Written resolution approving the accounts. The directors sign one after the other.",
      companyId: doc.companyId,
      generatedDocumentId: doc.id,
      signers,
      send: true,
    });
    await signAsRecipient(staffCtx, made.envelopeId, made.signerIds[0] ?? "", signers[0]?.name ?? "");
  }

  const doneTitle = "Engagement letter - Kopi Lane Holdings (signed)";
  if (!(await exists(doneTitle))) {
    const doc = await findFinalisedDocument(db, workspaceId, KOPI, "Engagement letter");
    const signers = await findDirectors(db, workspaceId, doc.companyId);
    const made = await makeEnvelope(staffCtx, {
      title: doneTitle,
      message: "Annual engagement letter for your signature.",
      companyId: doc.companyId,
      generatedDocumentId: doc.id,
      signers,
      send: true,
    });
    for (const [i, signer] of signers.entries()) {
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
      signers: (await findDirectors(db, workspaceId, doc.companyId)).slice(0, 1),
      send: true,
    });
    await voidEnvelope(staffCtx, { envelopeId: made.envelopeId, reason: "Fee wording changed; a new letter will be sent." });
  }
}
