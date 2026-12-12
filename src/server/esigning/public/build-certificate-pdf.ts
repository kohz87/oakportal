import { PDFDocument } from "pdf-lib";
import { collectStrings, createPdfFontSet, type FontReport } from "@/lib/pdf-fonts";
import { formatDateTime } from "@/lib/time/format";
import { certificateEventText } from "./certificate-event-text";
import { certificateSignerHeading } from "./certificate-signer-heading";
import type { CertificateEventLine } from "./collapse-certificate-events";
import { A4, MARGIN, type Cursor } from "./certificate-cursor";
import { drawBlock, type BlockLine } from "./draw-block";
import { drawLine as line } from "./draw-line";
import { drawPageHeaders } from "./draw-page-headers";

export interface CertificateInput {
  title: string;
  certificateId: string;
  completedAt: Date;
  companyName: string | null;
  documents: { fileName: string; pageCount: number; originalSha256: string; signedSha256: string }[];
  signers: {
    name: string;
    role: string | null;
    email: string | null;
    type: string;
    accessLabel: string;
    viewedAt: Date | null;
    consentedAt: Date | null;
    signedAt: Date | null;
    ip: string | null;
    userAgent: string | null;
  }[];
  events: CertificateEventLine[];
  // The full address of this certificate's verification page; absent when no public address is configured.
  verifyUrl?: string | null;
}

// The completion certificate: envelope facts, document fingerprints, signers with timestamps, and the audit trail. Every
// page carries the certificate ID and page number, and a document or signer stays together with its details.
// Text outside Latin-1 uses the bundled Noto fonts; characters no font covers are added to report.unsupported.
export async function buildCertificatePdf(input: CertificateInput, report?: FontReport): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fonts = await createPdfFontSet(doc, report);
  await fonts.prepare([...collectStrings({ ...input, events: [] }), ...input.events.map(certificateEventText)]);
  const page = doc.addPage(A4);
  const c: Cursor = {
    doc,
    page,
    // Set a little lower than on later pages so the large title clears the page header.
    y: A4[1] - MARGIN - 8,
    fonts,
  };
  // A user's own text is isolated so a right-to-left value does not reorder the English around it.
  const iso = (value: string) => "\u2068" + value + "\u2069";
  line(c, "Certificate of completion", { bold: true, size: 18 });
  line(c, "Oakportal electronic signing", { size: 10 });
  c.y -= 8;
  line(c, "Certificate ID: " + input.certificateId, { bold: true });
  line(c, "Envelope: " + iso(input.title), { bold: true });
  if (input.companyName) line(c, "Company: " + iso(input.companyName));
  line(c, "Completed: " + formatDateTime(input.completedAt) + " (Singapore time)");

  input.documents.forEach((d, index) => {
    const name = iso(d.fileName) + " (" + d.pageCount + " page" + (d.pageCount === 1 ? "" : "s") + ")";
    const lines = [
      { text: name },
      { text: "  SHA-256 before signing: " + d.originalSha256 },
      { text: "  SHA-256 after signing:  " + d.signedSha256 },
    ];
    drawBlock(c, lines, iso(d.fileName), index === 0 ? "Documents" : undefined);
  });

  input.signers.forEach((s, index) => {
    const heading = certificateSignerHeading(iso(s.name), s.role ? iso(s.role) : null, s.type);
    const lines: BlockLine[] = [{ text: heading, bold: true }];
    if (s.email) lines.push({ text: "  Email: " + iso(s.email) });
    lines.push({ text: "  Access: " + s.accessLabel });
    if (s.viewedAt) lines.push({ text: "  Viewed: " + formatDateTime(s.viewedAt) });
    if (s.consentedAt) lines.push({ text: "  Agreed to e-signing: " + formatDateTime(s.consentedAt) });
    if (s.signedAt) lines.push({ text: "  Signed: " + formatDateTime(s.signedAt) + " from IP " + (s.ip ?? "unknown") });
    if (s.userAgent) lines.push({ text: "  Browser: " + s.userAgent });
    drawBlock(c, lines, heading.slice(0, heading.lastIndexOf(" · ")), index === 0 ? "Signers" : undefined);
  });

  const check = input.verifyUrl
    ? "Check this certificate at " + input.verifyUrl + " using the certificate ID above."
    : "Check this certificate at the verification page with the certificate ID above.";
  const closing: BlockLine[] = [
    { text: "", size: 3 },
    { text: check, size: 9 },
    {
      text: "The file check accepts the latest version of the signed PDF of a document in this envelope, with or without this certificate at the end. This certificate on its own and earlier versions do not match.",
      size: 9,
    },
  ];

  // The closing note goes in one block with the last event, so it never stands alone on a page.
  input.events.forEach((e, index) => {
    const text = certificateEventText(e.who ? { ...e, who: iso(e.who) } : e);
    const lines = [{ text }, ...(index === input.events.length - 1 ? closing : [])];
    drawBlock(c, lines, undefined, index === 0 ? "Audit trail" : undefined);
  });
  if (input.events.length === 0) {
    c.section = undefined;
    drawBlock(c, closing);
  }
  drawPageHeaders(doc, fonts, input.certificateId);
  return doc.save();
}
