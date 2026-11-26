import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { maskEmail } from "./mask-email";

export interface CertificateView {
  title: string;
  certificateId: string;
  status: string;
  completedAt: Date | null;
  companyName: string;
  documents: { fileName: string; signedSha256: string | null }[];
  signers: { name: string; role: string; maskedEmail: string; signedAt: Date | null }[];
}

// The public certificate: what the certificate states, with signer emails masked. Reads only through the envelope's ctx.
// Only a completed envelope with issued copies has a certificate; anything else reads as not found.
export async function loadCertificateView(ctx: Ctx): Promise<CertificateView> {
  const scoped = getScopedDb(ctx);
  const envelopeId = ctx.linkId ?? "";
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: envelopeId } });
  if (!envelope || envelope.deletedAt || envelope.status !== "COMPLETED" || envelope.currentArtifactVersion === null) throw new NotFoundError("No certificate found.");
  const [company, documents, recipients, artifacts] = await Promise.all([
    envelope.companyId ? scoped.company.findFirst({ where: { id: envelope.companyId }, select: { name: true } }) : null,
    scoped.esigningEnvelopeDocument.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } }),
    scoped.esigningEnvelopeRecipient.findMany({ where: { envelopeId, removedAt: null }, orderBy: { signingOrder: "asc" } }),
    scoped.esigningIssuedArtifact.findMany({
      where: { envelopeId, kind: "SIGNED_DOCUMENT", version: envelope.currentArtifactVersion },
      select: { documentId: true, sha256: true },
    }),
  ]);
  return {
    title: envelope.title,
    certificateId: envelope.certificateId,
    status: envelope.status,
    completedAt: envelope.completedAt,
    companyName: company?.name ?? "",
    documents: documents.map((d) => ({
      fileName: d.fileName,
      signedSha256: artifacts.find((a) => a.documentId === d.id)?.sha256 ?? null,
    })),
    signers: recipients
      .filter((r) => r.type === "SIGNER")
      .map((r) => ({ name: r.name, role: r.role ?? "Signer", maskedEmail: maskEmail(r.email), signedAt: r.signedAt })),
  };
}
