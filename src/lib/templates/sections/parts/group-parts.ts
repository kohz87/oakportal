import type { SectionAttrs } from "../oak-node-schemas";
import { headIds } from "./head-ids";

// Sections as a list shows them: each with its parts after it (head-ids.ts), in the order of the first of each group, which is the section the others belong to.
export function groupParts<T>(all: readonly T[], attrsOf: (one: T) => Pick<SectionAttrs, "id" | "partOf">): [T, ...T[]][] {
  const heads = headIds(all.map(attrsOf));
  const headOf = (one: T) => heads.get(attrsOf(one).id)!;
  return all.flatMap((head): [T, ...T[]][] => (headOf(head) === attrsOf(head).id ? [[head, ...all.filter((one) => one !== head && headOf(one) === attrsOf(head).id)]] : []));
}
