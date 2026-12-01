import { parseDocument } from "htmlparser2";
import { checkXmlDepth } from "./check-xml-depth";
import type { WordXml } from "./oak-doc-types";

const DECLARATION = /^\s*<\?xml[^>]*\?>\s*/;

// Parses one Word XML part. Entities are kept raw so the part is written back exactly as it was read; the XML declaration is set
// aside because the parser would mangle it. Throws (plain English) for a part nested too deeply.
export function parseWordXml(xml: string): WordXml {
  checkXmlDepth(xml);
  const declaration = DECLARATION.exec(xml)?.[0] ?? "";
  const doc = parseDocument(xml.slice(declaration.length), { xmlMode: true, decodeEntities: false });
  return { declaration, doc };
}
