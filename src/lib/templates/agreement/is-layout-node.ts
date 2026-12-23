import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import { isRecord } from "@/lib/db/is-record";
import { findLookProblem } from "@/lib/templates/block-look/find-look-problem";

// Which nodes may stand in which, inside a layout.
const TEXT = ["text", "hardBreak", OAK_TAB];
const LINES = ["paragraph", "heading", "bulletList", "orderedList"];
const INSIDE: Readonly<Record<string, readonly string[]>> = {
  tableRow: ["tableCell", "tableHeader"], tableCell: LINES, tableHeader: LINES, bulletList: ["listItem"], orderedList: ["listItem"], listItem: LINES,
  paragraph: TEXT, heading: TEXT, text: [], hardBreak: [], [OAK_TAB]: [],
};

// True for a piece of an agreement block's layout that holds only what a table or a list of lines can, all the way down.
export function isLayoutNode(node: unknown, allowed: readonly string[] = LINES): boolean {
  if (!isRecord(node) || typeof node.type !== "string" || !allowed.includes(node.type)) return false;
  if (Object.keys(node).some((key) => !["type", "attrs", "content", "marks", "text"].includes(key))) return false;
  if (node.attrs !== undefined && !isRecord(node.attrs)) return false;
  if (node.marks !== undefined && !(Array.isArray(node.marks) && node.marks.every((mark) => isRecord(mark) && typeof mark.type === "string"))) return false;
  if (findLookProblem(node)) return false;
  if (node.type === "text" ? typeof node.text !== "string" || node.text === "" || node.content !== undefined : node.text !== undefined) return false;
  // A cell reaching over several rows would cross from one company or service into the next.
  if (isRecord(node.attrs) && Number(node.attrs.rowspan ?? 1) > 1) return false;
  return node.content === undefined || (Array.isArray(node.content) && node.content.every((child) => isLayoutNode(child, INSIDE[node.type as string]!)));
}
