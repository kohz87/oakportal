import type { ParentNode } from "domhandler";
import { childNamed } from "../../../src/lib/templates/oak-doc/child-named";
import { findDescendants } from "../../../src/lib/templates/oak-doc/find-descendants";
import type { PageMargins } from "../../../src/lib/templates/template-page-css";

// The page margins of a Word document, in millimetres: those of its last section, or Word's own.
export function wordPageMargins(doc: ParentNode): PageMargins {
  const own = childNamed(findDescendants(doc, "w:sectPr").at(-1), "w:pgMar")?.attribs;
  const side = (name: string) => {
    const value = Math.abs(Number(own?.["w:" + name] ?? 1440));
    return ((Number.isFinite(value) ? value : 1440) / 1440) * 25.4;
  };
  return { top: side("top"), right: side("right"), bottom: side("bottom"), left: side("left") };
}
