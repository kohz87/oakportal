import { FIELD_LOOK } from "@/lib/templates/field-look/field-look-types";
import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import { OAK_AGREEMENT, OAK_REF, OAK_SECTION, OAK_SIGNATURE } from "./oak-node-schemas";

// What the template editor can make, and so all that a sectioned template may hold. In a template a field is {{key}} text, so oakField is not
// here. A test compares both lists with the editor's own schema.
export const TEMPLATE_NODE_TYPES: ReadonlySet<string> = new Set([
  "doc", "text", "paragraph", "heading", "hardBreak", "horizontalRule", "blockquote", "codeBlock",
  "bulletList", "orderedList", "listItem", "table", "tableRow", "tableHeader", "tableCell",
  OAK_SECTION, OAK_REF, OAK_SIGNATURE, OAK_AGREEMENT, OAK_TAB,
]);

export const TEMPLATE_MARK_TYPES: ReadonlySet<string> = new Set(["bold", "italic", "underline", "strike", "code", "link", "textStyle", FIELD_LOOK]);
