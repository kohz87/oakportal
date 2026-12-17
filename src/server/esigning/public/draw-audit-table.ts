import { ESIGN_COLORS } from "../brand-colors";
import { MARGIN, type Cursor } from "./certificate-cursor";
import { certificateEventCells } from "./certificate-event-cells";
import type { CertificateEventLine } from "./collapse-certificate-events";
import { drawRow } from "./draw-row";
import { startSection } from "./draw-section";
import { hexRgb } from "./hex-rgb";
import { rowHeight, type RowCell } from "./row-height";

// The audit trail: one table row per event, with a timeline dot per row, joined to the previous dot on the same page.
export function drawAuditTable(c: Cursor, events: CertificateEventLine[]): void {
  const iso = (value: string) => "⁨" + value + "⁩";
  startSection(c, "Audit trail", 45);
  if (events.length === 0) {
    drawRow(c, [{ x: 0, width: 499, text: "No events recorded.", color: ESIGN_COLORS.muted }]);
    c.section = undefined;
    return;
  }
  const header: RowCell[] = [
    { x: 0, width: 22, text: "#", size: 7.5, color: ESIGN_COLORS.muted },
    { x: 34, width: 160, text: "Event", size: 7.5, color: ESIGN_COLORS.muted },
    { x: 198, width: 180, text: "Details", size: 7.5, color: ESIGN_COLORS.muted },
    { x: 382, width: 117, text: "Date and time (SGT)", size: 7.5, color: ESIGN_COLORS.muted, right: true },
  ];
  drawRow(c, header, { rule: true });
  c.header = header;
  const dotX = MARGIN + 26;
  let previous: { page: Cursor["page"]; y: number } | null = null;
  events.forEach((e, index) => {
    const cells = certificateEventCells({ ...e, who: e.who ? iso(e.who) : null });
    const row: RowCell[] = [
      { x: 0, width: 22, text: String(index + 1), size: 8.5, color: ESIGN_COLORS.muted },
      { x: 34, width: 160, text: cells.event, size: 8.5 },
      { x: 198, width: 180, text: cells.details, size: 8.5 },
      { x: 382, width: 117, text: cells.date, size: 8.5, right: true },
    ];
    const height = rowHeight(c.fonts, row).height;
    drawRow(c, row, { fill: index % 2 === 1 ? ESIGN_COLORS.soft : undefined, rule: true });
    const middle = c.y + height / 2;
    if (previous && previous.page === c.page) {
      c.page.drawLine({ start: { x: dotX, y: previous.y }, end: { x: dotX, y: middle }, thickness: 0.5, color: hexRgb(ESIGN_COLORS.faint) });
    }
    c.page.drawCircle({ x: dotX, y: middle, size: 2.5, color: hexRgb(ESIGN_COLORS.faint) });
    previous = { page: c.page, y: middle };
  });
  c.header = undefined;
  c.section = undefined;
}
