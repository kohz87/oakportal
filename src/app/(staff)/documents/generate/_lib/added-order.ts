import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveSectionNodes } from "@/lib/live-doc/live-section-nodes";
import { sameJson } from "@/lib/live-doc/same-json";
import { typedResolutionCopies } from "@/lib/live-doc/typed-resolution-copies";

// The order of a document that gets a numbered section, without the place its template keeps for resolutions: the new one stands there instead of the blank resolution (arrange-sections.ts). Once somebody wrote
// in the blank one it stays. made: the document as it comes from the answers alone, in the form the editor gives it, as live has.
export function addedOrder({ made, live }: { made: LiveDocument; live: LiveDocument }, order: readonly string[], numbered: boolean): string[] {
  const blanks = (one: LiveDocument) => typedResolutionCopies(one).map(({ copy, person }) => [copy, person.fields]);
  if (!numbered || !sameJson(blanks(live), blanks(made))) return [...order];
  const places = new Set(liveSectionNodes(live).flatMap(({ attrs }) => (attrs.repeat === "resolutions" ? [attrs.id] : [])));
  return order.filter((id) => !places.has(id));
}
