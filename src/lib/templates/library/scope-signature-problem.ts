import { holdsNodeType } from "@/lib/templates/sections/holds-node-type";
import { OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { kindOfCategory } from "./kind-of-category";

// Why wording cannot be that of a scope of work, or null. An agreement keeps a scope as plain text, so a signature block in it prints lines that nobody is given to sign.
// isUsed: a service has the section as its scope, whatever its kind.
export function scopeSignatureProblem(doc: TiptapNode, { category, isUsed }: { category: string; isUsed: boolean }): string | null {
  const isScope = kindOfCategory(category) === "scope";
  if (!(isScope || isUsed) || !holdsNodeType(doc, OAK_SIGNATURE)) return null;
  const why = isScope ? "A scope of work can't hold a signature block, because nobody could sign there. " : "This section is the scope of work of a service, so it can't hold a signature block: nobody could sign there. ";
  return why + "Take the block out and put it in the template of the letter instead.";
}
