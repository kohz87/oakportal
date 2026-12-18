import { formatDateTime } from "@/lib/time/format";
import { ESIGN_COLORS } from "../brand-colors";
import type { Cursor } from "./certificate-cursor";
import type { CertificateInput } from "./build-certificate-pdf";
import { drawRow } from "./draw-row";

// The summary strip (status, completion time, signers who signed, audit event count), then the envelope line. The company is
// named in the header band; it is printed here only when the band had to cut it, so the full name is on the certificate.
export function drawCertificateSummary(c: Cursor, input: CertificateInput, companyCut: boolean): void {
  const iso = (value: string) => "⁨" + value + "⁩";
  const signers = input.signers.filter((s) => s.type === "SIGNER");
  const signed = signers.filter((s) => s.signedAt).length;
  const labels = [
    { x: 0, width: 95, text: "Status", size: 7.5, color: ESIGN_COLORS.muted },
    { x: 100, width: 170, text: "Completed (SGT)", size: 7.5, color: ESIGN_COLORS.muted },
    { x: 275, width: 120, text: "Recipients signed", size: 7.5, color: ESIGN_COLORS.muted },
    { x: 400, width: 99, text: "Audit events", size: 7.5, color: ESIGN_COLORS.muted },
  ];
  const values = [
    { x: 0, width: 95, text: "Completed", size: 11, bold: true, color: ESIGN_COLORS.oaktree },
    { x: 100, width: 170, text: formatDateTime(input.completedAt), size: 11 },
    { x: 275, width: 120, text: signed + " of " + signers.length, size: 11 },
    { x: 400, width: 99, text: String(input.events.length), size: 11 },
  ];
  drawRow(c, labels);
  drawRow(c, values, { rule: true });
  c.y -= 6;
  drawRow(c, [{ x: 0, width: 499, text: "Envelope: " + iso(input.title), size: 10, bold: true }]);
  if (companyCut && input.companyName) drawRow(c, [{ x: 0, width: 499, text: "Company: " + iso(input.companyName), size: 10 }]);
}
