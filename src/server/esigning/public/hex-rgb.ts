import { rgb, type RGB } from "pdf-lib";

// A "#RRGGBB" colour as a pdf-lib colour.
export function hexRgb(hex: string): RGB {
  const n = parseInt(hex.replace(/^#/, ""), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
