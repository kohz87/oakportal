import type { PDFPage } from "pdf-lib";
import { ESIGN_COLORS } from "../brand-colors";
import { hexRgb } from "./hex-rgb";

// The small line icon beside a certificate section heading. `top` is the icon's top edge in PDF units (its bottom is top - 14).
// Ported from Oakcloud's drawSectionIcon (recipient is "signers", document is "documents"); the shapes are the same.
export function drawSectionIcon(page: PDFPage, kind: "signers" | "history" | "documents" | "verification", x: number, top: number): void {
  const s = 14;
  const left = x;
  const bottom = top - s;
  const cx = left + s / 2;
  const cy = bottom + s / 2;
  const color = hexRgb(ESIGN_COLORS.ink);
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, color, thickness: 1 });

  if (kind === "signers") {
    page.drawCircle({ x: left + s * 0.35, y: bottom + s * 0.7, size: s * 0.14, borderColor: color, borderWidth: 1 });
    line(left + s * 0.13, bottom + s * 0.28, left + s * 0.13, bottom + s * 0.4);
    line(left + s * 0.13, bottom + s * 0.4, left + s * 0.28, bottom + s * 0.48);
    line(left + s * 0.28, bottom + s * 0.48, left + s * 0.5, bottom + s * 0.48);
    line(left + s * 0.58, bottom + s * 0.29, left + s * 0.7, bottom + s * 0.17);
    line(left + s * 0.7, bottom + s * 0.17, left + s * 0.92, bottom + s * 0.43);
    return;
  }
  if (kind === "history") {
    page.drawCircle({ x: cx, y: cy, size: s * 0.34, borderColor: color, borderWidth: 1 });
    line(cx, cy, cx, cy + s * 0.2);
    line(cx, cy, cx - s * 0.16, cy + s * 0.06);
    line(left + s * 0.04, cy + s * 0.12, left + s * 0.16, cy + s * 0.27);
    line(left + s * 0.04, cy + s * 0.12, left + s * 0.2, cy + s * 0.1);
    return;
  }
  if (kind === "documents") {
    const x1 = left + s * 0.2;
    const x2 = left + s * 0.8;
    const y1 = bottom + s * 0.12;
    const y2 = bottom + s * 0.88;
    const fold = s * 0.22;
    line(x1, y1, x1, y2);
    line(x1, y2, x2 - fold, y2);
    line(x2 - fold, y2, x2, y2 - fold);
    line(x2, y2 - fold, x2, y1);
    line(x2, y1, x1, y1);
    line(x2 - fold, y2, x2 - fold, y2 - fold);
    line(x2 - fold, y2 - fold, x2, y2 - fold);
    line(x1 + s * 0.12, bottom + s * 0.48, x2 - s * 0.12, bottom + s * 0.48);
    line(x1 + s * 0.12, bottom + s * 0.32, x2 - s * 0.12, bottom + s * 0.32);
    return;
  }
  // A shield with a tick: the verification section.
  const points = [
    [cx, bottom + s * 0.92],
    [left + s * 0.2, bottom + s * 0.78],
    [left + s * 0.2, bottom + s * 0.45],
    [cx, bottom + s * 0.08],
    [left + s * 0.8, bottom + s * 0.45],
    [left + s * 0.8, bottom + s * 0.78],
    [cx, bottom + s * 0.92],
  ];
  for (let i = 0; i < points.length - 1; i += 1) line(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
  line(left + s * 0.35, bottom + s * 0.5, left + s * 0.47, bottom + s * 0.38);
  line(left + s * 0.47, bottom + s * 0.38, left + s * 0.7, bottom + s * 0.64);
}
