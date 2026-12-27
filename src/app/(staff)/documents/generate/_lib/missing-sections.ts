import { isAddedSection } from "@/lib/templates/sections/is-added-section";
import { partIdOf } from "@/lib/templates/sections/parts/part-id-of";

// The sections added to a document (order: all it should have) that are not in it (here), because they cannot be put in now. Taking a section out takes it from the order too, so it is none of these, and neither
// is what stood under the heading of one that is here (parts/part-id-of.ts): the library says now that it is one text.
export function missingSections(order: readonly string[], here: readonly string[]): string[] {
  return order.filter((id) => isAddedSection(id) && !here.includes(id) && !here.some((one) => partIdOf(one) === id));
}
