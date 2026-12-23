import { ESIGN_COLORS } from "../brand-colors";
import { MARGIN, A4, CARD_GAP, type Cursor } from "./certificate-cursor";
import type { CertificateInput } from "./build-certificate-pdf";
import { certificateSignerHeading } from "./certificate-signer-heading";
import { drawRow } from "./draw-row";
import { startSection } from "./draw-section";
import { ensureRoom } from "./ensure-room";
import { hexRgb } from "./hex-rgb";
import { pickSignerColor } from "../signer-colors";
import { summarizeUserAgent } from "./summarize-user-agent";
import { formatDateTime } from "@/lib/time/format";
import { rowHeight, type RowCell } from "./row-height";

// One person's card: who they are, then (for a signer) a table of when they viewed, agreed and signed, from which IP and on
// what browser. The card stays on one page when it fits there.
export function drawSignerCard(c: Cursor, signer: CertificateInput["signers"][number], index: number, first: boolean): void {
  const iso = (value: string) => "⁨" + value + "⁩";
  const heading = certificateSignerHeading(iso(signer.name), signer.role ? iso(signer.role) : null, signer.type);
  // The stored colour, so it does not shift when someone else was removed. A value pdf-lib cannot read is not used.
  const color = /^#[0-9a-f]{6}$/i.test(signer.color ?? "") ? signer.color! : pickSignerColor(index);
  const muted = ESIGN_COLORS.muted;
  const identity: RowCell[][] = [
    [
      { x: 8, width: 430, text: heading, size: 10, bold: true, color },
      { x: 441, width: 50, text: "#" + (index + 1), right: true, color: muted },
    ],
  ];
  if (signer.email) identity.push([{ x: 8, width: 480, text: "Email: " + iso(signer.email), color: muted }]);
  identity.push([
    signer.type === "CC"
      ? { x: 8, width: 480, text: "Receives a copy. Does not sign." }
      : { x: 8, width: 480, text: "Access: " + signer.accessLabel },
  ]);
  // A signature made before there were IDs has none, and the card says nothing of it.
  if (signer.signatureId) identity.push([{ x: 8, width: 480, text: "Signature ID: " + signer.signatureId }]);
  if (signer.signatureNote) identity.push([{ x: 8, width: 480, text: signer.signatureNote }]);

  const table: RowCell[][] = [];
  const events: { label: string; at: Date | null; ip: string; device: string }[] = [];
  if (signer.type !== "CC") {
    table.push([
      { x: 8, width: 112, text: "Event", size: 7.5, color: muted },
      { x: 124, width: 98, text: "Date and time (SGT)", size: 7.5, color: muted },
      { x: 226, width: 98, text: "IP address", size: 7.5, color: muted },
      { x: 328, width: 171, text: "Device", size: 7.5, color: muted },
    ]);
    events.push(
      { label: "Viewed", at: signer.viewedAt, ip: "-", device: "-" },
      { label: "Agreed to e-signing", at: signer.consentedAt, ip: signer.consentIp ?? "-", device: summarizeUserAgent(signer.consentUserAgent) ?? "-" },
      { label: "Signed", at: signer.signedAt, ip: signer.ip ?? "-", device: summarizeUserAgent(signer.userAgent) ?? "-" },
    );
  }
  const eventRows: RowCell[][] = events.map((e) => {
    const time = e.at ? formatDateTime(e.at) : "-";
    return [
      { x: 16, width: 104, text: e.label, size: 8.5 },
      { x: 124, width: 98, text: time, size: 8.5 },
      { x: 226, width: 98, text: e.at ? e.ip : "-", size: 8.5 },
      { x: 328, width: 171, text: e.at ? e.device : "-", size: 8.5 },
    ];
  });
  const browser: RowCell[] | null = signer.userAgent
    ? [{ x: 8, width: 483, text: "Browser: " + signer.userAgent, size: 7.5, color: muted }]
    : null;
  const all = [...identity, ...table, ...eventRows, ...(browser ? [browser] : [])];
  // The first row is drawn with a point more padding above and below.
  const total = all.reduce((sum, row) => sum + rowHeight(c.fonts, row).height, 2);
  const whole = total <= A4[1] - 2 * MARGIN - 60;
  const label = heading.lastIndexOf(" · ") >= 0 ? heading.slice(0, heading.lastIndexOf(" · ")) : heading;

  if (first) startSection(c, "Signers", whole ? total : 45);
  else {
    c.y -= CARD_GAP;
    ensureRoom(c, whole ? total : 45);
  }
  if (!whole) c.item = label;

  identity.forEach((row, n) => drawRow(c, row, { fill: ESIGN_COLORS.soft, pad: n === 0 ? 4 : 3 }));
  table.forEach((row, n) => drawRow(c, row, n === 0 ? { rule: true } : {}));
  eventRows.forEach((row, n) => {
    const height = rowHeight(c.fonts, row).height;
    drawRow(c, row, { rule: true });
    // Level with the first line of the row, also when a cell wraps.
    const dotY = c.y + height - 9;
    const e = events[n]!;
    const dot = e.at ? { color: hexRgb(ESIGN_COLORS.oaktree) } : { borderColor: hexRgb(ESIGN_COLORS.faint), borderWidth: 0.5 };
    c.page.drawCircle({ x: MARGIN + 8, y: dotY, size: 2.5, ...dot });
  });
  if (browser) drawRow(c, browser);

  c.item = undefined;
}
