import { PDFDocument } from "pdf-lib";
import { collectStrings, createPdfFontSet, type FontReport } from "@/lib/pdf-fonts";
import { certificateEventCells } from "./certificate-event-cells";
import type { CertificateEventLine } from "./collapse-certificate-events";
import { A4, MARGIN, type Cursor } from "./certificate-cursor";
import { drawAuditTable } from "./draw-audit-table";
import { drawCertificateBand } from "./draw-certificate-band";
import { drawCertificateSummary } from "./draw-certificate-summary";
import { drawDocumentTable } from "./draw-document-table";
import { drawSignerCard } from "./draw-signer-card";
import { drawVerification } from "./draw-verification";
import { drawPageHeaders } from "./draw-page-headers";

export interface CertificateInput {
  title: string;
  certificateId: string;
  completedAt: Date;
  companyName: string | null;
  // The workspace's own name, shown in the header band.
  firmName?: string | null;
  documents: { fileName: string; pageCount: number; originalSha256: string; signedSha256: string }[];
  signers: {
    name: string;
    role: string | null;
    email: string | null;
    type: string;
    accessLabel: string;
    // Said under the access line when a saved picture was applied.
    signatureNote?: string | null;
    signatureId?: string | null;
    viewedAt: Date | null;
    consentedAt: Date | null;
    signedAt: Date | null;
    ip: string | null;
    userAgent: string | null;
    consentIp?: string | null;
    consentUserAgent?: string | null;
    // The colour the signer was given on the placement view.
    color?: string | null;
  }[];
  events: CertificateEventLine[];
  // The full address of this certificate's verification page; absent when no public address is configured.
  verifyUrl?: string | null;
}

// The completion certificate, in Oakcloud's layout: a header band, a summary strip, a card for each signer, the audit trail
// and document tables, and the verification block. Every page carries the certificate ID and page number, and a document or
// signer stays together with its details. Text outside Latin-1 uses the bundled Noto fonts; characters no font covers are
// added to report.unsupported.
export async function buildCertificatePdf(input: CertificateInput, report?: FontReport): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fonts = await createPdfFontSet(doc, report);
  const eventText = input.events.flatMap((e) => Object.values(certificateEventCells(e)));
  await fonts.prepare([...collectStrings({ ...input, events: [] }), ...eventText]);
  const c: Cursor = { doc, page: doc.addPage(A4), y: A4[1] - MARGIN, fonts };

  const companyCut = drawCertificateBand(c, { certificateId: input.certificateId, companyName: input.companyName, firmName: input.firmName ?? null });
  drawCertificateSummary(c, input, companyCut);
  input.signers.forEach((signer, index) => drawSignerCard(c, signer, index, index === 0));
  drawAuditTable(c, input.events);
  drawDocumentTable(c, input.documents);
  drawVerification(c, input.verifyUrl ?? null);
  drawPageHeaders(doc, fonts, input.certificateId);
  return doc.save();
}
