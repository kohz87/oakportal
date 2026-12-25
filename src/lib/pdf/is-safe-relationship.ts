import type { WordRelationship } from "@/lib/templates/oak-doc/read-relationships";

// The inside parts Word itself makes. Those that hold XML must be .xml files, because those are the ones refuseEmbeddedPages reads.
const XML_PARTS = new Set(
  ("officeDocument styles stylesWithEffects settings webSettings fontTable theme themeOverride numbering header footer footnotes endnotes comments commentsExtended " +
    "commentsIds commentsExtensible people glossaryDocument customXml customXmlProps chart chartEx chartStyle chartColorStyle chartUserShapes diagramData diagramLayout " +
    "diagramQuickStyle diagramColors diagramDrawing core-properties extended-properties custom-properties control").split(" "),
);
const OTHER_PARTS = new Set("image hdphoto font package oleObject activeXControlBinary thumbnail".split(" "));

// Whether a relationship of a Word file may stay in the copy LibreOffice gets: a web link, or an inside part of a kind Word makes. An address on the
// network or the disk is not an inside part, whatever its TargetMode says.
export function isSafeRelationship({ type, target, external }: WordRelationship): boolean {
  if (type === "hyperlink") return true;
  if (external || /^([a-z][a-z0-9+.-]*:|\/\/|\\)/i.test(target)) return false;
  return XML_PARTS.has(type) ? /^[^?#]+\.xml$/i.test(target) : OTHER_PARTS.has(type);
}
