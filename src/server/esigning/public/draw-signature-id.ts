import { degrees, type PDFPage } from "pdf-lib";
import type { PdfFontSet } from "@/lib/pdf-fonts";
import { ESIGN_COLORS } from "../brand-colors";
import { findFreeLine } from "./find-free-line";
import { hexRgb } from "./hex-rgb";
import type { ViewMapper } from "./map-view-to-page";

// The largest size of the line, and the most of the box it may take: the rest stays the signature's.
const SIZE = 6.5;
const SHARE = 0.3;
const LINE = 1.25;
// Tried in turn where the page leaves little room.
const SMALLER = [1, 0.8, 0.6];

export type ViewBox = { left: number; top: number; width: number; height: number };

// Prints the ID of a signature under it, in the signature's own box and clear of the words and lines of the page (marks), and returns the part of the box that is left for the
// signature above it. On a small box the word before the ID goes first, then the letters get smaller. A box with no free place prints none: the certificate has it.
export function drawSignatureId(page: PDFPage, fonts: PdfFontSet, view: ViewMapper, box: ViewBox, signatureId: string, marks: readonly ViewBox[]): ViewBox {
  const long = "Signature ID: " + signatureId;
  for (const part of SMALLER) {
    const tallest = Math.min(SIZE, (box.height * SHARE) / LINE) * part;
    const text = fonts.measure(long, tallest) <= box.width ? long : signatureId;
    const size = Math.min(tallest, (tallest * box.width) / fonts.measure(text, tallest));
    const free = findFreeLine(box, marks, fonts.measure(text, size), size * LINE);
    if (!free) continue;
    const at = view.toPage(free.left, free.top + size * (LINE - 0.3));
    fonts.draw(page, text, { x: at.x, y: at.y, size, color: hexRgb(ESIGN_COLORS.muted), rotate: degrees(view.rotation), baseDirection: "ltr" });
    return { ...box, height: free.top - box.top };
  }
  return box;
}
