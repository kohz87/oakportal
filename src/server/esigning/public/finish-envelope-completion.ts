import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { buildCertificateInput } from "./build-certificate-input";
import { buildCertificatePdf } from "./build-certificate-pdf";
import { claimCompletionRun } from "./claim-completion-run";
import { fileVaultCopies, type VaultCopyInput } from "./file-vault-copies";
import { loadCompletionBundle } from "./load-completion-bundle";
import { LostCompletionClaim } from "./lost-completion-claim";
import { markCompletionFailed } from "./mark-completion-failed";
import { nextArtifactVersion } from "./next-artifact-version";
import { onEnvelopeCompleted } from "@/server/agreements/on-envelope-completed";
import { notifyCompletion, type IssuedForMail } from "./notify-completion";
import { stampEnvelopeDocument } from "./stamp-envelope-document";
import { storeIssuedArtifact } from "./store-issued-artifact";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

export type CompletionOutcome = "done" | "skipped" | "failed";

// The completion pipeline: stamp every document, fingerprint it, issue the certificate, file copies in the vault, mark
// the run done and then mail the notices (a mail error is logged and does not fail the run). Runs once per claim.
// On failure the envelope stays COMPLETED with status FAILED for a retry, which issues the next artifact version.
export async function finishEnvelopeCompletion(workspaceId: string, envelopeId: string): Promise<CompletionOutcome> {
  const ctx = makeSystemCtx(workspaceId, "E-signing", []);
  const claimId = await claimCompletionRun(workspaceId, envelopeId);
  if (!claimId) return "skipped";
  try {
    const bundle = await loadCompletionBundle(ctx, envelopeId);
    const version = await nextArtifactVersion(ctx, envelopeId);
    const completedAt = bundle.envelope.completedAt ?? new Date();
    const fingerprints: { documentId: string; signedSha256: string }[] = [];
    const signed: VaultCopyInput[] = [];
    const mailDocs: IssuedForMail["documents"] = [];
    for (const doc of bundle.documents) {
      const { bytes } = await stampEnvelopeDocument(ctx, bundle, doc.id);
      const name = doc.fileName.replace(/\.pdf$/i, "") + " (signed).pdf";
      const issued = await storeIssuedArtifact(ctx, {
        envelopeId,
        documentId: doc.id,
        kind: "SIGNED_DOCUMENT",
        version,
        name,
        bytes,
        sourceDigests: { original: doc.originalHash },
      });
      fingerprints.push({ documentId: doc.id, signedSha256: issued.sha256 });
      signed.push({ documentId: doc.id, name, storedFileId: issued.storedFileId, originalFileName: doc.fileName });
      mailDocs.push({ documentId: doc.id, artifactId: issued.artifact.id, name });
    }
    const certBytes = await buildCertificatePdf(buildCertificateInput(bundle, fingerprints, completedAt));
    const certName = "Certificate " + bundle.envelope.certificateId + ".pdf";
    const certificate = await storeIssuedArtifact(ctx, {
      envelopeId,
      documentId: null,
      kind: "CERTIFICATE",
      version,
      name: certName,
      bytes: certBytes,
      sourceDigests: {},
    });
    // The vault copies and the "done" mark are one transaction: a failure between them files nothing, so a retry never
    // files the copies twice. Done is recorded before any mail goes out: a retry would mail people twice.
    let lostClaim = false;
    await fileVaultCopies(ctx, bundle, signed, { name: certName, storedFileId: certificate.storedFileId }, async (tx) => {
      const marked = await tx.esigningEnvelope.updateMany({
        where: { id: envelopeId, workspaceId, pdfGenerationClaimId: claimId },
        data: { pdfGenerationStatus: "COMPLETED", currentArtifactVersion: version, pdfGenerationClaimId: null, pdfGenerationError: null },
      });
      if (marked.count !== 1) {
        lostClaim = true;
        throw new LostCompletionClaim();
      }
    }).catch((error: unknown) => {
      if (!(error instanceof LostCompletionClaim)) throw error;
    });
    if (lostClaim) return "skipped";
    // An agreement whose letter was in this envelope is activated now. A failure is logged and never fails the run: the
    // agreement stays a draft and can be activated by hand.
    try {
      await onEnvelopeCompleted(ctx, envelopeId);
    } catch (activationError) {
      logUnexpectedError("Agreement activation after e-signing failed", activationError);
    }
    try {
      const base = publicBaseUrl();
      await notifyCompletion(
        ctx,
        bundle,
        { documents: mailDocs, certificate: { artifactId: certificate.artifact.id, name: certName } },
        base ? base.replace(/\/+$/, "") : null,
        new Date(),
      );
    } catch (mailError) {
      logUnexpectedError("E-signing completion mail failed", mailError);
    }
    return "done";
  } catch (error) {
    logUnexpectedError("E-signing completion failed", error);
    await markCompletionFailed(ctx, envelopeId, claimId, error);
    return "failed";
  }
}
