import { ESIGN_COLORS } from "../brand-colors";
import type { CertificateInput } from "./build-certificate-pdf";
import type { Cursor } from "./certificate-cursor";
import { drawRow } from "./draw-row";
import { startSection } from "./draw-section";
import { ensureRoom } from "./ensure-room";
import { rowHeight, type RowCell } from "./row-height";

// The documents: per file its name and page count, then the SHA-256 before and after signing.
export function drawDocumentTable(c: Cursor, documents: CertificateInput["documents"]): void {
  if (documents.length === 0) return;
  const iso = (value: string) => "⁨" + value + "⁩";
  const muted = ESIGN_COLORS.muted;
  const header: RowCell[] = [
    { x: 0, width: 420, text: "File name", size: 7.5, color: muted },
    { x: 430, width: 69, text: "Pages", size: 7.5, color: muted, right: true },
  ];
  const headerHeight = rowHeight(c.fonts, header).height;
  documents.forEach((d, index) => {
    const pages = d.pageCount + " page" + (d.pageCount === 1 ? "" : "s");
    const rows: RowCell[][] = [
      [
        { x: 0, width: 420, text: iso(d.fileName), size: 9.5 },
        { x: 430, width: 69, text: pages, size: 9.5, right: true },
      ],
      [{ x: 8, width: 491, text: "SHA-256 before signing: " + d.originalSha256, size: 7.5, color: muted }],
      [{ x: 8, width: 491, text: "SHA-256 after signing: " + d.signedSha256, size: 7.5, color: muted }],
    ];
    const block = rows.reduce((sum, row) => sum + rowHeight(c.fonts, row).height, 0);
    if (index === 0) {
      startSection(c, "Documents", headerHeight + block);
      drawRow(c, header, { rule: true });
      c.header = header;
    } else {
      ensureRoom(c, block);
    }
    drawRow(c, rows[0]!);
    drawRow(c, rows[1]!);
    drawRow(c, rows[2]!, { rule: true });
  });
  c.header = undefined;
  c.section = undefined;
}
