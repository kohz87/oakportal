import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { safeHref } from "@/lib/templates/safe-href";

// The web and mail addresses a Word document links to, by relationship id. Any other target is left out, so it never becomes a link.
export function readWordLinks(xml: string | undefined): Map<string, string> {
  if (!xml) return new Map();
  return new Map(
    findDescendants(parseWordXml(xml).doc, "Relationship").flatMap(({ attribs }): [string, string][] => {
      const target = decodeXmlText(attribs.Target ?? "").trim();
      return attribs.Id && safeHref(target) ? [[attribs.Id, target]] : [];
    }),
  );
}
