import type { BlockLook } from "./block-look-types";
import { lookCss } from "./look-css";
import { writeLookMarker } from "./write-look-marker";

// The name of the CSS property that carries a look. No browser reads it. Everything that reads a page back (the editor, the Word file, the HTML cleaner) goes by it alone
// and never by the CSS beside it, and a page without it is read as pages were before there were looks.
export const LOOK_PROPERTY = "--oak-look";

// A look as the style of an element: the marker, and the CSS made from it.
export function lookStyle(look: BlockLook): string {
  return [[LOOK_PROPERTY, writeLookMarker(look)], ...lookCss(look)].map(([name, value]) => name + ":" + value).join(";");
}
