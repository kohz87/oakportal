import { ESIGN_COLORS } from "../brand-colors";
import { MARGIN, SECTION_GAP, type Cursor } from "./certificate-cursor";
import { ensureRoom } from "./ensure-room";
import { drawSectionIcon } from "./draw-section-icon";
import { hexRgb } from "./hex-rgb";

// Starts a certificate section: its icon and title, with room kept for the heading and at least `firstHeight` of what follows.
export function startSection(c: Cursor, title: "Signers" | "Audit trail" | "Documents" | "Verification", firstHeight: number): void {
  c.section = c.item = c.header = undefined;
  c.y -= SECTION_GAP;
  ensureRoom(c, 24 + firstHeight);
  const icon = title === "Signers" ? "signers" : title === "Audit trail" ? "history" : title === "Documents" ? "documents" : "verification";
  drawSectionIcon(c.page, icon, MARGIN, c.y);
  c.fonts.draw(c.page, title, {
    x: MARGIN + 22,
    y: c.y - 12,
    size: 12,
    bold: true,
    color: hexRgb(ESIGN_COLORS.ink),
    baseDirection: "ltr",
  });
  c.y -= 22;
  c.section = title;
}
