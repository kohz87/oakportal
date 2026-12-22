import type { IntakeKind } from "@/server/intake/intake-kind";

// The inbox address for one source (null is All). The selected item and the page are not kept when the source changes; an item's own
// link keeps the page it is on, so choosing a row does not move the list.
export function intakeHref(kind: IntakeKind | null, itemId?: string, page?: number): string {
  const params = new URLSearchParams();
  if (kind) params.set("source", kind);
  if (itemId) params.set("item", itemId);
  if (page && page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? "/documents/intake?" + query : "/documents/intake";
}
