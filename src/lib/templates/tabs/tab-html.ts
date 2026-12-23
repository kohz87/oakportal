import { lookStyle } from "@/lib/templates/block-look/look-style";

// The editor's node for a tab in a line of text.
export const OAK_TAB = "oakTab";

// A tab on a printed page: an empty place in the line, as wide as from the text before it to the next stop of its paragraph. How wide that is only a browser knows once the line is laid out, so the printer and
// the editor set it (lay-out-tabs.ts); until then it is half an inch. The tab character in it is not seen, and keeps the words on both sides apart where only the text is read.
export const TAB_HTML = '<span style="' + lookStyle({ kind: "tab", look: {} }) + '">\t</span>';
