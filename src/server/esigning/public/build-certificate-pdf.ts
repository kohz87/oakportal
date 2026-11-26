import { PDFDocument, StandardFonts } from "pdf-lib";
import { formatDate, formatDateTime } from "@/lib/time/format";
import { A4, MARGIN, type Cursor } from "./certificate-cursor";
import { drawLine as line } from "./draw-line";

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
  events: { at: Date; label: string; who: string | null; ip: string | null }[];
}

// The completion certificate: envelope facts, document fingerprints, signers with timestamps, and the audit trail.
export async function buildCertificatePdf(input: CertificateInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage(A4);
  const c: Cursor = {
    doc,
    page,
    y: A4[1] - MARGIN,
    font: await doc.embedFont(StandardFonts.Helvetica),
    bold: await doc.embedFont(StandardFonts.HelveticaBold),
  };
  line(c, "Certificate of completion", { bold: true, size: 18 });
  line(c, "Oakportal electronic signing", { size: 10 });
  c.y -= 8;
  line(c, "Certificate ID: " + input.certificateId, { bold: true });
  line(c, "Envelope: " + input.title, { bold: true });
  if (input.companyName) line(c, "Company: " + input.companyName);
  line(c, "Completed: " + formatDateTime(input.completedAt) + " (Singapore time)");
  c.y -= 8;
  line(c, "Documents", { bold: true, size: 12 });
  for (const d of input.documents) {
    line(c, d.fileName + " (" + d.pageCount + " page" + (d.pageCount === 1 ? "" : "s") + ")");
    line(c, "  SHA-256 before signing: " + d.originalSha256);
    line(c, "  SHA-256 after signing:  " + d.signedSha256);
  }
  c.y -= 8;
  line(c, "Signers", { bold: true, size: 12 });
  for (const s of input.signers) {
    line(c, s.name + (s.role ? " (" + s.role + ")" : "") + " · " + s.type.toLowerCase(), { bold: true });
    if (s.email) line(c, "  Email: " + s.email);
    line(c, "  Access: " + s.accessLabel);
    if (s.viewedAt) line(c, "  Viewed: " + formatDateTime(s.viewedAt));
    if (s.consentedAt) line(c, "  Agreed to e-signing: " + formatDateTime(s.consentedAt));
    if (s.signedAt) line(c, "  Signed: " + formatDateTime(s.signedAt) + " from IP " + (s.ip ?? "unknown"));
    if (s.userAgent) line(c, "  Browser: " + s.userAgent);
  }
  c.y -= 8;
  line(c, "Audit trail", { bold: true, size: 12 });
  for (const e of input.events) {
    const who = e.who ? " · " + e.who : "";
    const ip = e.ip ? " · IP " + e.ip : "";
    line(c, formatDate(e.at) + " " + formatDateTime(e.at).slice(-5) + "  " + e.label + who + ip);
  }
  c.y -= 8;
  line(c, "Check this certificate at the verification page with the certificate ID above.", { size: 9 });
  return doc.save();
}
