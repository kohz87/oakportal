import { isAddedSection } from "@/lib/templates/sections/is-added-section";

// The sections added to a document (order: all it should have) that are not in it (here), because they cannot be put in now. Taking a section out takes it from the order too, so it is none of these.
export function missingSections(order: readonly string[], here: readonly string[]): string[] {
  return order.filter((id) => isAddedSection(id) && !here.includes(id));
}
