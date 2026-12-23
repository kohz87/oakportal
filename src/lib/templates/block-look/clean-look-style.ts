import { LOOK_PROPERTY } from "./look-style";
import { splitLookStyle } from "./split-look-style";
import { writeLookMarker } from "./write-look-marker";

// A style attribute for the HTML cleaner: of a look only its marker stays, and only when it means one. The CSS is made again afterwards (rewrite-look-styles.ts).
export function cleanLookStyle(style: string): string {
  if (!style.includes(LOOK_PROPERTY)) return style;
  const { look, rest } = splitLookStyle(style);
  return [rest, look ? LOOK_PROPERTY + ":" + writeLookMarker(look) : ""].filter(Boolean).join(";");
}
