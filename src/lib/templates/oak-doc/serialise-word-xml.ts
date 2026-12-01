import render from "dom-serializer";
import type { WordXml } from "./oak-doc-types";

// Writes a parsed Word XML part back out, with its original declaration.
export function serialiseWordXml(parsed: WordXml): string {
  return parsed.declaration + render(parsed.doc, { xmlMode: true, decodeEntities: false, encodeEntities: false });
}
