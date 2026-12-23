import { LOOK_PROPERTY, lookStyle } from "./look-style";
import { readLookMarker } from "./read-look-marker";

// Cleaned HTML with the CSS of each look beside its marker again.
export function rewriteLookStyles(html: string): string {
  if (!html.includes(LOOK_PROPERTY)) return html;
  return html.replace(new RegExp("(<[a-z][^<>]* style=\"[^\"<>]*)" + LOOK_PROPERTY + ":([^;\"<>]*)", "g"), (_all, before: string, marker: string) => {
    const look = readLookMarker(marker);
    return before + (look ? lookStyle(look) : "");
  });
}
