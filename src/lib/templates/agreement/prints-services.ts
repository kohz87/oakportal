import { OAK_AGREEMENT } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// Whether text prints the services of an agreement with their scope of work. One that prints only its fees or companies needs no wording of a scope.
export function printsServices(node: TiptapNode): boolean {
  if (node.type === OAK_AGREEMENT) return (node.attrs?.prints as { part?: unknown } | undefined)?.part === "services";
  return (node.content ?? []).some(printsServices);
}
