import { isRecord } from "@/lib/db/is-record";
import { EMPTY_DETAILS_HIDDEN } from "@/lib/templates/empty-details/hides-empty-details";
import { findLookProblem } from "@/lib/templates/block-look/find-look-problem";
import { pageLetterSchema } from "@/lib/templates/letter/page-letter";
import { ownMarginsSchema } from "@/lib/templates/margins/page-margins-schema";
import { OAK_AGREEMENT, OAK_FIELD, OAK_NODE_ATTRS, OAK_REF, OAK_SECTION, OAK_SIGNATURE } from "./oak-node-schemas";

const NODE_KEYS = new Set(["type", "attrs", "content", "marks", "text"]);
const ONE_PIECE: readonly string[] = [OAK_FIELD, OAK_REF, OAK_SIGNATURE, OAK_AGREEMENT];
const DAMAGED = "A part of the document is not valid.";

// Why editor JSON does not keep the shared contract, or null when it does: every node has the editor's shape, the Oakportal nodes have
// valid attributes, the whole text a font of the list, one-piece nodes hold nothing, and sections have different ids and sit only where asked ("root": the node given is
// the section; "children": directly under it). Which other node types are allowed is the editor's business, not this check's.
export function findNodeProblem(root: unknown, sectionsAt: "root" | "children"): string | null {
  const sectionDepth = sectionsAt === "root" ? 0 : 1;
  const ids = new Set<string>();
  const stack: { node: unknown; depth: number }[] = [{ node: root, depth: 0 }];
  for (let next = stack.pop(); next; next = stack.pop()) {
    const { node, depth } = next;
    if (!isRecord(node) || typeof node.type !== "string" || node.type === "" || Object.keys(node).some((key) => !NODE_KEYS.has(key))) return DAMAGED;
    const { type, attrs, content, marks, text } = node;
    if (attrs !== undefined && !isRecord(attrs)) return DAMAGED;
    if (type === "doc" && attrs?.page != null && !pageLetterSchema.safeParse(attrs.page).success) return "The font of the whole text is not one Oakportal has. Choose it again.";
    if (type === "doc" && attrs?.margins != null && !ownMarginsSchema.safeParse(attrs.margins).success) return "The page margins are not ones Oakportal can print. Set them again.";
    if (type === "doc" && attrs?.emptyDetails != null && attrs.emptyDetails !== EMPTY_DETAILS_HIDDEN) return DAMAGED;
    if (type === "text" ? typeof text !== "string" || text === "" || content !== undefined : text !== undefined) return DAMAGED;
    if (marks !== undefined && !(Array.isArray(marks) && marks.every((mark) => isRecord(mark) && typeof mark.type === "string"))) return DAMAGED;
    const look = findLookProblem(node);
    if (look) return look;
    if (Object.hasOwn(OAK_NODE_ATTRS, type)) {
      const parsed = OAK_NODE_ATTRS[type as keyof typeof OAK_NODE_ATTRS].safeParse(attrs);
      if (!parsed.success) return parsed.error.issues[0]?.message ?? DAMAGED;
      if (type === OAK_SECTION) {
        if (depth !== sectionDepth) return "A section cannot sit inside another section or block.";
        const { id } = attrs as { id: string };
        if (ids.has(id)) return "Two sections have the same id.";
        ids.add(id);
      }
      if (ONE_PIECE.includes(type) && content !== undefined) return DAMAGED;
    }
    if (content === undefined) continue;
    if (!Array.isArray(content)) return DAMAGED;
    for (const child of content) stack.push({ node: child, depth: depth + 1 });
  }
  return null;
}
