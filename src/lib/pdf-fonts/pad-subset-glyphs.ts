import fontkit from "@pdf-lib/fontkit";
import { patchSubsetPrototype } from "./patch-subset-prototype";

// @pdf-lib/fontkit 1.1.1 copies glyph records into a subset without padding them. A TrueType glyph record with an odd
// length then shifts the next record by one byte for the short loca format (offsets are stored divided by two), so the
// following glyphs (Chinese, accented Latin) decode as garbage. This wraps TTFSubset._addGlyph once per process and pads
// every odd-length record with one zero byte. Done at run time rather than by re-saving the font files, so it also
// covers any font that is swapped in later.
let installed = false;

// Any parsed TrueType font will do: the subset class is shared by all fonts.
export function installSubsetGlyphPadding(fontBytes: Uint8Array): void {
  if (installed) return;
  const probe = fontkit.create(Buffer.from(fontBytes)) as unknown as { createSubset(): object };
  patchSubsetPrototype(Object.getPrototypeOf(probe.createSubset()) as Record<PropertyKey, unknown>);
  installed = true;
}
