import type { BlockLook } from "./block-look-types";
import { lookCss } from "./look-css";
import { LOOK_PROPERTY } from "./look-style";
import { readLookMarker } from "./read-look-marker";

// A style attribute taken apart: the look its marker means, and the rest without the CSS that was made from it. A style without a marker comes back as it is; a marker
// that means nothing is dropped, and the CSS beside it is left to whoever reads the rest.
export function splitLookStyle(style: string): { look: BlockLook | null; rest: string } {
  if (!style.includes(LOOK_PROPERTY)) return { look: null, rest: style };
  const parts = style.split(";").map((part) => part.trim()).filter(Boolean);
  const nameOf = (part: string) => part.slice(0, part.indexOf(":")).trim().toLowerCase();
  const marker = parts.find((part) => nameOf(part) === LOOK_PROPERTY);
  const look = marker ? readLookMarker(marker.slice(marker.indexOf(":") + 1)) : null;
  const made = new Set([LOOK_PROPERTY, ...(look ? lookCss(look).map(([name]) => name) : [])]);
  return { look, rest: parts.filter((part) => !made.has(nameOf(part))).join(";") };
}
