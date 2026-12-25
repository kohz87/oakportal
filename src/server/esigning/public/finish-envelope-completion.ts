import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { FontReport } from "@/lib/pdf-fonts";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { automationEventKey } from "@/server/automations/events/automation-event-key";
import { emitAutomationEvent } from "@/server/automations/events/emit-automation-event";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { certificateFileName } from "../certificate-file-name";
import { signedCopyName } from "../signed-copy-name";
import { buildCertificateInput } from "./build-certificate-input";
import { buildCertificatePdf } from "./build-certificate-pdf";
import { claimCompletionRun } from "./claim-completion-run";
import { fileVaultCopies, type VaultCopyInput } from "./file-vault-copies";
import { loadCompletionBundle } from "./load-completion-bundle";
import { LostCompletionClaim } from "./lost-completion-claim";
import { markCompletionFailed } from "./mark-completion-failed";
import { nextArtifactVersion } from "./next-artifact-version";
import { planSignedCopyFilings } from "@/server/sharepoint/filing/plan-signed-copy-filings";
import type { SignedCopyForFiling } from "@/server/sharepoint/filing/signed-copy-for-filing";
import { onEnvelopeCompleted } from "@/server/agreements/on-envelope-completed";
import type { IssuedForMail } from "./completion-files";
import { makeDocumentsWithCertificate } from "./make-documents-with-certificate";
import { notifyCompletion } from "./notify-completion";
import { vaultCopiesWithCertificate } from "./vault-copies-with-certificate";
import { stampEnvelopeDocument } from "./stamp-envelope-document";
import { storeIssuedArtifact } from "./store-issued-artifact";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";

export type CompletionOutcome = "done" | "skipped" | "failed";

// The completion pipeline: stamp every document, fingerprint it, issue the certificate, make each document's copy with the
// certificate at the end, file those combined copies in the vault (the certificate is not filed on its own), mark the run done and then mail the notices (a mail error is logged and
// does not fail the run). Runs once per claim. defer lets a request run the mails after its response; without it they run now.
// On failure the envelope stays COMPLETED with status FAILED for a retry, which issues the next artifact version.
export async function finishEnvelopeCompletion(
  ctx: Ctx,
  envelopeId: string,
  options: { defer?: (task: () => Promise<void>) => Promise<void> } = {},
): Promise<CompletionOutcome> {
  const workspaceId = ctx.workspaceId;
  const claimId = await claimCompletionRun(workspaceId, envelopeId);
  if (!claimId) return "skipped";
  try {
    const bundle = await loadCompletionBundle(ctx, envelopeId);
    const version = await nextArtifactVersion(ctx, envelopeId);
    const completedAt = bundle.envelope.completedAt ?? new Date();
    const fontReport: FontReport = { unsupported: new Set() };
    const fingerprints: { documentId: string; signedSha256: string }[] = [];
    const signed: VaultCopyInput[] = [];
    const mailDocs: IssuedForMail["documents"] = [];
    const filingCopies: SignedCopyForFiling[] = [];
    for (const doc of bundle.documents) {
      const { bytes } = await stampEnvelopeDocument(ctx, bundle, doc.id, fontReport);
      const boxes = new Set(bundle.fieldDefinitions.filter((field) => field.documentId === doc.id).map((field) => field.id));
      const isSigned = bundle.values.some((value) => value.signatureFileId !== null && boxes.has(value.fieldDefinitionId));
      const name = signedCopyName(doc.fileName, isSigned);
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
      mailDocs.push({ documentId: doc.id, name, signed: { artifactId: issued.artifact.id, storedFileId: issued.storedFileId, size: bytes.byteLength }, combined: null });
      filingCopies.push({ documentId: doc.id, fileName: doc.fileName, sha256: issued.sha256, size: bytes.byteLength, fromGenerated: doc.sourceKind === "GENERATED", isSigned });
    }
    // APP_PUBLIC_URL only: the certificate is never reissued, so the staff address (APP_URL) must not be printed on it.
    const publicAddress = process.env.APP_PUBLIC_URL?.trim().replace(/\/+$/, "");
    const verifyUrl = publicAddress ? publicAddress + "/verify/" + bundle.envelope.certificateId : null;
    // The firm name heads the certificate. Failing to read it never fails a completion.
    const firm = await getWorkspaceFirm(workspaceId).catch((error: unknown) => {
      logUnexpectedError("esigning certificate firm name", error);
      return null;
    });
    const content = buildCertificateInput(bundle, fingerprints, completedAt, verifyUrl, firm?.name.trim() || null);
    const certBytes = await buildCertificatePdf(content, fontReport);
    const certName = certificateFileName(bundle.envelope.certificateId);
    const certificate = await storeIssuedArtifact(ctx, {
      envelopeId,
      documentId: null,
      kind: "CERTIFICATE",
      version,
      name: certName,
      bytes: certBytes,
      sourceDigests: {},
    });
    const documentsForMail = await makeDocumentsWithCertificate(ctx, { envelopeId, version, documents: mailDocs, certificateBytes: certBytes });
    // The vault copies and the "done" mark are one transaction: a failure between them files nothing, so a retry never
    // files the copies twice. Done is recorded before any mail goes out: a retry would mail people twice.
    // SharePoint filings are queued in the same transaction (none when SharePoint is not set up or cannot be read: that never stops a completion).
    const filings = await planSignedCopyFilings(ctx, bundle.envelope, bundle.companyName, filingCopies);
    // The vault gets each document's combined copy (signed copy with the certificate appended), never the certificate as a document of its own.
    const vault = vaultCopiesWithCertificate(signed, documentsForMail);
    if (vault.withoutCertificate.length > 0) {
      logUnexpectedError("E-signing vault copy filed without the certificate", new Error("Document ids: " + vault.withoutCertificate.join(", ")));
    }
    let lostClaim = false;
    await fileVaultCopies(ctx, bundle, vault.copies, async (tx) => {
      const marked = await tx.esigningEnvelope.updateMany({
        where: { id: envelopeId, workspaceId, pdfGenerationClaimId: claimId },
        data: { pdfGenerationStatus: "COMPLETED", currentArtifactVersion: version, pdfGenerationClaimId: null, pdfGenerationError: null },
      });
      if (marked.count !== 1) {
        lostClaim = true;
        throw new LostCompletionClaim();
      }
      if (filings.length > 0) await tx.esigningSharePointFiling.createMany({ data: filings, skipDuplicates: true });
      await emitAutomationEvent(tx, ctx, {
        trigger: "ENVELOPE_COMPLETED",
        eventKey: automationEventKey({ trigger: "ENVELOPE_COMPLETED", subjectId: envelopeId }),
        subjectId: envelopeId,
      });
      if (fontReport.unsupported.size > 0) {
        // Staff see this in the audit history: those characters are printed as "?" on the signed PDF or certificate.
        await writeAudit(tx, ctx, {
          action: "ESIGNING_PDF_CHARACTERS_UNSUPPORTED",
          resource: "esigning",
          resourceId: envelopeId,
          summary: "Warning: " + fontReport.unsupported.size + " character(s) could not be printed and show as \"?\" on the signed PDF or certificate: " + [...fontReport.unsupported].slice(0, 10).join(" "),
        });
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
    const send = async () => {
      try {
        const base = publicBaseUrl();
        await notifyCompletion(
          ctx,
          bundle,
          {
            documents: documentsForMail,
            certificate: { artifactId: certificate.artifact.id, storedFileId: certificate.storedFileId, size: certBytes.byteLength, name: certName },
          },
          base ? base.replace(/\/+$/, "") : null,
          new Date(),
        );
      } catch (mailError) {
        logUnexpectedError("E-signing completion mail failed", mailError);
      }
    };
    await (options.defer ?? ((task) => task()))(send);
    return "done";
  } catch (error) {
    logUnexpectedError("E-signing completion failed", error);
    await markCompletionFailed(ctx, envelopeId, claimId, error);
    return "failed";
  }
}
